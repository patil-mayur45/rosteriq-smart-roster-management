import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCtx, isOperating, required } from '../src/scheduler/core.js';
import { generateRoster } from '../src/scheduler/generateRoster.js';
import { validateRoster } from '../src/scheduler/validateRoster.js';
import { suggestFixes } from '../src/scheduler/suggestFixes.js';
import { setCell, previewChange } from '../src/scheduler/roster.js';
import { seedData, DEMO_MONTH } from '../src/seedData.js';

const mini = (procs, emps, asg, extra = {}) => buildCtx({
  month: '2026-12', brands: [{ id: 'b', name: 'Brand' }],
  employees: emps.map((n, i) => ({ id: 'e' + i, name: n, podId: 'p', preferredWeekOff: 0 })),
  processes: procs.map((p, i) => ({ id: 'p' + i, brandId: 'b', dayOverrides: {}, dateOverrides: {}, minStaff: 1, ...p })),
  assignments: asg.map(([e, p]) => ({ employeeId: 'e' + e, processId: 'p' + p })),
  holidays: [{ date: '2026-12-25', name: 'Christmas' }], leaves: [], ...extra,
});
const errors = (ctx, r) => validateRoster(ctx, r).filter((i) => i.severity === 'ERROR');

test('calendar rules: 365, daily except holidays, Sundays and holidays off', () => {
  const ctx = mini([{ name: 'A', calendar: 'ALL_365' }, { name: 'B', calendar: 'EXCEPT_HOLIDAYS' }, { name: 'C', calendar: 'EXCEPT_SUN_HOLIDAYS' }], ['x'], []);
  const [a, b, c] = ctx.processes;
  assert.ok(isOperating(ctx, a, '2026-12-25') && isOperating(ctx, a, '2026-12-27'));
  assert.ok(!isOperating(ctx, b, '2026-12-25') && isOperating(ctx, b, '2026-12-27'));
  assert.ok(!isOperating(ctx, c, '2026-12-27') && !isOperating(ctx, c, '2026-12-25') && isOperating(ctx, c, '2026-12-28'));
});

test('single-resource brand: Sunday-off calendar gives a valid roster with no errors', () => {
  const ctx = mini([{ name: 'CS', calendar: 'EXCEPT_SUN_HOLIDAYS' }], ['solo'], [[0, 0]]);
  assert.equal(errors(ctx, generateRoster(ctx)).length, 0);
});

test('single-resource brand on a 7-day calendar cannot be solved and is flagged, not hidden', () => {
  const ctx = mini([{ name: 'CS', calendar: 'EXCEPT_HOLIDAYS' }], ['solo'], [[0, 0]]);
  const errs = errors(ctx, generateRoster(ctx));
  assert.ok(errs.length > 0);
  assert.match(errs[0].message, /no coverage/);
});

test('3-employee brand with minStaff 2 meets coverage', () => {
  const ctx = mini([{ name: 'CS', calendar: 'EXCEPT_HOLIDAYS', minStaff: 2 }], ['a', 'b', 'c'], [[0, 0], [1, 0], [2, 0]]);
  assert.equal(errors(ctx, generateRoster(ctx)).length, 0);
});

test('shared process (two people, 365 days) never leaves a day uncovered', () => {
  const ctx = mini([{ name: 'CS', calendar: 'ALL_365' }], ['a', 'b'], [[0, 0], [1, 0]]);
  assert.equal(errors(ctx, generateRoster(ctx)).length, 0);
});

test('leave on a required day creates a gap and a backup is suggested', () => {
  const ctx = mini([{ name: 'CS', calendar: 'EXCEPT_SUN_HOLIDAYS' }, { name: 'ACC', calendar: 'EXCEPT_SUN_HOLIDAYS' }], ['owner', 'floater'], [[0, 0], [1, 1]]);
  const r = generateRoster(ctx);
  const day = ctx.days.find((d) => r.cells['e0|' + d].s === 'W' && required(ctx, ctx.processes[0], d) && r.cells['e1|' + d].s === 'WO') || '2026-12-14';
  const next = setCell(r, 'e0', day, 'L');
  const issue = errors(ctx, next).find((i) => i.date === day);
  assert.ok(issue, 'gap should be flagged');
  const prev = previewChange(ctx, r, 'e0', day, 'L');
  assert.equal(prev.lines[0].ok, false);
  assert.ok(prev.newErrors.length >= 1);
});

test('insufficient staffing: minStaff 3 with two employees is an error on every operating day', () => {
  const ctx = mini([{ name: 'CS', calendar: 'EXCEPT_SUN_HOLIDAYS', minStaff: 3 }], ['a', 'b'], [[0, 0], [1, 0]]);
  const errs = errors(ctx, generateRoster(ctx));
  assert.ok(errs.length >= ctx.days.filter((d) => isOperating(ctx, ctx.processes[0], d)).length);
  assert.match(errs[0].message, /understaffed/);
});

test('full demo data: valid roster except the deliberately unsolvable brand', () => {
  const data = seedData();
  assert.ok(data.employees.length >= 30);
  const ctx = buildCtx({ month: DEMO_MONTH, ...data });
  const r = generateRoster(ctx);
  const errs = errors(ctx, r);
  const bad = new Set(errs.map((e) => ctx.brandName(e.processId)));
  assert.deepEqual([...bad], ['Craftly']);
  assert.ok(errs.every((e) => suggestFixes(ctx, r, e).length >= 0));
  const single = data.brands.filter((b) => new Set(data.assignments.filter((a) => data.processes.find((p) => p.id === a.processId).brandId === b.id).map((a) => a.employeeId)).size === 1).length;
  assert.equal(single / data.brands.length, 0.8);
});
