import { Pod, Employee, Brand, Process, Assignment, Holiday, Leave, Roster, Audit, Setting } from './models.js';
import { seedData, DEMO_MONTH } from './seedData.js';
import { buildCtx } from './scheduler/core.js';
import { generateRoster } from './scheduler/generateRoster.js';

const put = (M, rows) => M.insertMany(rows.map(({ id, ...r }) => ({ _id: id, ...r })));

export async function resetDemo() {
  await Promise.all([Pod, Employee, Brand, Process, Assignment, Holiday, Leave, Roster, Audit, Setting].map((M) => M.deleteMany({})));
  const d = seedData();
  await Promise.all([put(Pod, d.pods), put(Employee, d.employees), put(Brand, d.brands), put(Process, d.processes), put(Assignment, d.assignments), put(Holiday, d.holidays), put(Leave, d.leaves), Setting.create({ key: 'main', maxConsecutive: 6 })]);
  const r = generateRoster(buildCtx({ month: DEMO_MONTH, ...d }));
  await Roster.create({ month: DEMO_MONTH, status: 0, cells: r.cells, covers: r.covers });
  await Audit.create({ message: 'Demo data loaded and roster generated for ' + DEMO_MONTH });
}

export async function ensureSeed() { if (!(await Employee.countDocuments())) await resetDemo(); }
