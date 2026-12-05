import { Router } from 'express';
import { Pod, Employee, Brand, Process, Assignment, Holiday, Leave, Roster, Audit, Setting } from './models.js';
import { buildCtx } from './scheduler/core.js';
import { generateRoster } from './scheduler/generateRoster.js';
import { validateRoster, coverageGrid } from './scheduler/validateRoster.js';
import { suggestFixes } from './scheduler/suggestFixes.js';
import { setCell, applyFix, previewChange } from './scheduler/roster.js';
import { resetDemo } from './seed.js';

const router = Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
const ser = ({ _id, ...r }) => ({ ...r, id: String(_id) });
const COLS = { pods: Pod, employees: Employee, brands: Brand, processes: Process, assignments: Assignment, holidays: Holiday, leaves: Leave };
const STATUSES = ['W', 'WO', 'L', 'C', 'H'];
const STEPS = ['Draft', 'Pod lead review', 'Published'];
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const log = (message) => Audit.create({ message });

async function loadAll() {
  const sorted = (M) => M.find().sort({ seq: 1 }).lean();
  const [pods, employees, brands, processes, assignments, holidays, leaves, setting] = await Promise.all([
    ...Object.values(COLS).map(sorted), Setting.findOne({ key: 'main' }).lean(),
  ]);
  return { pods: pods.map(ser), employees: employees.map(ser), brands: brands.map(ser), processes: processes.map(ser), assignments: assignments.map(ser), holidays: holidays.map(ser), leaves: leaves.map(ser), maxConsecutive: setting?.maxConsecutive ?? 6 };
}
const getRoster = async (month) => { const r = await Roster.findOne({ month }).lean(); return r && { month, status: r.status, cells: r.cells || {}, covers: r.covers || [] }; };
const saveRoster = (month, r) => Roster.findOneAndUpdate({ month }, { $set: { cells: r.cells, covers: r.covers, status: r.status ?? 0 } }, { upsert: true });
const errorIds = (ctx, r) => new Set(validateRoster(ctx, r).filter((i) => i.severity === 'ERROR').map((i) => i.id));
const checkMonth = (m) => { if (!MONTH.test(m || '')) throw bad('month must look like 2026-12'); return m; };

// One call returns everything the UI needs: data, roster, issues with suggestions and the coverage grid.
async function buildState(month) {
  const data = await loadAll();
  const roster = await getRoster(month);
  const ctx = buildCtx({ month, ...data });
  let issues = [], coverage = null;
  if (roster) {
    issues = validateRoster(ctx, roster).map((i) => ({ ...i, suggestions: suggestFixes(ctx, roster, i) }));
    coverage = coverageGrid(ctx, roster);
  }
  const logs = await Audit.find().sort({ at: -1 }).limit(8).lean();
  return { month, days: ctx.days, data, roster, issues, coverage, log: logs.map((l) => ({ at: l.at, message: l.message })), steps: STEPS };
}

router.get('/state', wrap(async (req, res) => res.json(await buildState(checkMonth(req.query.month || '2026-12')))));

router.post('/roster/generate', wrap(async (req, res) => {
  const month = checkMonth(req.body.month);
  const ctx = buildCtx({ month, ...(await loadAll()) });
  const r = generateRoster(ctx);
  await Roster.findOneAndUpdate({ month }, { $set: { cells: r.cells, covers: r.covers, status: 0 } }, { upsert: true });
  await log(`Roster generated for ${month}`);
  res.json({ ok: true });
}));

// Incremental edit: change one cell, update the leave record, re-validate. No full rebuild.
router.put('/roster/cell', wrap(async (req, res) => {
  const { month, employeeId, date, status } = req.body;
  if (!STATUSES.includes(status)) throw bad('invalid status');
  const roster = await getRoster(checkMonth(month));
  if (!roster) throw bad('Generate a roster for this month first');
  const ctx = buildCtx({ month, ...(await loadAll()) });
  const before = errorIds(ctx, roster);
  await Leave.deleteMany({ employeeId, date });
  if (status === 'L' || status === 'C') await Leave.create({ employeeId, date, type: status });
  const next = setCell(roster, employeeId, date, status);
  await saveRoster(month, next);
  const newErrors = [...errorIds(ctx, next)].filter((id) => !before.has(id)).length;
  await log(`${ctx.empById.get(employeeId)?.name} set to ${status} on ${date}`);
  res.json({ newErrors });
}));

router.post('/roster/fix', wrap(async (req, res) => {
  const { month, employeeId, date, processId } = req.body;
  const roster = await getRoster(checkMonth(month));
  if (!roster) throw bad('No roster');
  await saveRoster(month, applyFix(roster, employeeId, date, processId));
  await log(`Backup applied: ${employeeId} covers ${processId} on ${date}`);
  res.json({ ok: true });
}));

router.post('/roster/status', wrap(async (req, res) => {
  const { month, reason } = req.body;
  const roster = await getRoster(checkMonth(month));
  if (!roster) throw bad('No roster');
  const ctx = buildCtx({ month, ...(await loadAll()) });
  const errors = validateRoster(ctx, roster).filter((i) => i.severity === 'ERROR').length;
  const next = Math.min(2, roster.status + 1);
  if (next === 2 && errors && !String(reason || '').trim()) throw bad(`${errors} coverage error(s) remain. Provide an override reason to publish.`);
  await Roster.updateOne({ month }, { $set: { status: next } });
  await log(next === 2 && errors ? `Published with override "${reason}" (${errors} errors)` : `Status moved to ${STEPS[next]}`);
  res.json({ status: next });
}));

router.post('/preview', wrap(async (req, res) => {
  const { month, employeeId, date, status } = req.body;
  const roster = await getRoster(checkMonth(month));
  if (!roster) throw bad('Generate a roster first');
  const ctx = buildCtx({ month, ...(await loadAll()) });
  res.json(previewChange(ctx, roster, employeeId, date, status));
}));

router.put('/settings', wrap(async (req, res) => {
  const n = Number(req.body.maxConsecutive);
  if (!(n >= 3 && n <= 12)) throw bad('maxConsecutive must be 3 to 12');
  await Setting.findOneAndUpdate({ key: 'main' }, { $set: { maxConsecutive: n } }, { upsert: true });
  res.json({ ok: true });
}));

router.post('/seed/reset', wrap(async (req, res) => { await resetDemo(); res.json({ ok: true }); }));

// Generic CRUD so managers can change employees, brands, processes, pods, assignments and holidays without code changes.
const col = (req) => COLS[req.params.col] || (() => { throw bad('unknown collection', 404); })();
router.post('/data/:col', wrap(async (req, res) => res.status(201).json(ser((await col(req).create(req.body)).toObject()))));
router.put('/data/:col/:id', wrap(async (req, res) => {
  const doc = await col(req).findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true }).lean();
  if (!doc) throw bad('not found', 404);
  res.json(ser(doc));
}));
router.delete('/data/:col/:id', wrap(async (req, res) => {
  const M = col(req), id = req.params.id;
  if (M === Pod && (await Employee.exists({ podId: id }))) throw bad('Pod still has employees. Move them first.');
  if (M === Employee) await Promise.all([Assignment.deleteMany({ employeeId: id }), Leave.deleteMany({ employeeId: id })]);
  if (M === Process) await Assignment.deleteMany({ processId: id });
  if (M === Brand) {
    const ps = (await Process.find({ brandId: id }).lean()).map((p) => p._id);
    await Promise.all([Assignment.deleteMany({ processId: { $in: ps } }), Process.deleteMany({ brandId: id })]);
  }
  await M.findByIdAndDelete(id);
  res.json({ ok: true });
}));

export default router;
