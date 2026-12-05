import { dowOf, isOperating, required, available } from './core.js';

// Generates a monthly roster. Mandatory coverage is checked per candidate day;
// preferred weekly-off days only break ties. Anything unsolvable is left for validateRoster to flag.
export function generateRoster(ctx) {
  const cells = {};
  // Step 1: fixed items. Leaves and comp-offs first, then days when every process of the employee is closed.
  for (const e of ctx.employees) {
    const ps = (ctx.byEmp.get(e.id) || []).map((id) => ctx.procById.get(id));
    for (const d of ctx.days) {
      const lv = ctx.leaves.find((l) => l.employeeId === e.id && l.date === d);
      let s = 'W';
      if (lv) s = lv.type;
      else if (ps.length && ps.every((p) => !isOperating(ctx, p, d))) s = ctx.hol.has(d) ? 'H' : 'WO';
      cells[e.id + '|' + d] = { s };
    }
  }
  const roster = { cells, covers: [] };
  // Step 2: weekly offs. Most constrained employees (fewest co-workers) choose first.
  const spare = (e) => Math.min(9, ...(ctx.byEmp.get(e.id) || []).map((pid) => ctx.byProc.get(pid).length));
  const order = [...ctx.employees].sort((a, b) => spare(a) - spare(b));
  for (const week of ctx.weeks) {
    for (const e of order) {
      if (week.some((d) => cells[e.id + '|' + d].s !== 'W')) continue; // already has an off day this week
      const ps = (ctx.byEmp.get(e.id) || []).map((id) => ctx.procById.get(id));
      let best = week[0], bestScore = Infinity;
      for (const d of week) {
        let shortage = 0; // coverage lost across ALL processes this employee covers
        for (const p of ps) shortage += Math.max(0, required(ctx, p, d) - available(ctx, roster, p, d, e.id));
        const load = ctx.employees.reduce((n, x) => n + (cells[x.id + '|' + d].s === 'WO' ? 1 : 0), 0); // fairness spread
        const score = shortage * 1000 + (dowOf(d) === e.preferredWeekOff ? 0 : 40) + load * 3;
        if (score < bestScore) { bestScore = score; best = d; }
      }
      cells[e.id + '|' + best] = { s: 'WO' };
    }
  }
  return roster;
}
