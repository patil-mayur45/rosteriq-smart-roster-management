// Pure helpers shared by the scheduler. No database or HTTP code lives here.
export const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const dowOf = (d) => new Date(d + 'T00:00:00Z').getUTCDay();

export function monthDays(month) {
  const [y, m] = month.split('-').map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${y}-${String(m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`);
}

// Monday-based week chunks. Partial weeks at the month edges with fewer than 6 days get no weekly off
// (the employee is owed a day off per full week, and edge weeks are balanced in the adjacent month).
export function weeksOf(days) {
  const w = [];
  for (const d of days) {
    if (!w.length || dowOf(d) === 1) w.push([]);
    w[w.length - 1].push(d);
  }
  return w.filter((x) => x.length >= 6);
}

// Builds lookup tables once so every scheduler function stays fast and side-effect free.
export function buildCtx({ month, employees, brands, processes, assignments, holidays = [], leaves = [], maxConsecutive = 6 }) {
  const days = monthDays(month);
  const procById = new Map(processes.map((p) => [p.id, p]));
  const brandById = new Map(brands.map((b) => [b.id, b]));
  const byProc = new Map(processes.map((p) => [p.id, []]));
  const byEmp = new Map(employees.map((e) => [e.id, []]));
  for (const a of assignments) {
    if (byProc.has(a.processId) && byEmp.has(a.employeeId)) {
      byProc.get(a.processId).push(a.employeeId);
      byEmp.get(a.employeeId).push(a.processId);
    }
  }
  return {
    month, days, weeks: weeksOf(days), employees, processes, leaves, maxC: maxConsecutive,
    hol: new Map(holidays.map((h) => [h.date, h.name])),
    empById: new Map(employees.map((e) => [e.id, e])),
    procById, brandById, byProc, byEmp,
    brandName: (pid) => brandById.get(procById.get(pid)?.brandId)?.name ?? '?',
  };
}

// BRAND/PROCESS OPERATING CALENDAR (separate from any employee's personal schedule).
export function isOperating(ctx, p, d) {
  if (p.calendar === 'ALL_365') return true;
  const holiday = ctx.hol.has(d);
  if (p.calendar === 'EXCEPT_HOLIDAYS') return !holiday;
  return !holiday && dowOf(d) !== 0; // EXCEPT_SUN_HOLIDAYS
}

// Required staff = operating ? (date override > weekday override > minStaff) : 0
export function required(ctx, p, d) {
  if (!isOperating(ctx, p, d)) return 0;
  const byDate = p.dateOverrides?.[d];
  if (byDate != null) return byDate;
  const byDay = p.dayOverrides?.[dowOf(d)];
  return byDay != null ? byDay : p.minStaff;
}

export const cellOf = (r, e, d) => r.cells[e + '|' + d] || { s: 'W' };

// Staff actually working for a process on a date (assigned employees + approved backup covers).
export function available(ctx, r, p, d, exclude) {
  let n = 0;
  for (const e of ctx.byProc.get(p.id) || []) if (e !== exclude && cellOf(r, e, d).s === 'W') n++;
  for (const c of r.covers || []) {
    if (c.processId === p.id && c.date === d && c.employeeId !== exclude && cellOf(r, c.employeeId, d).s === 'W') n++;
  }
  return n;
}
