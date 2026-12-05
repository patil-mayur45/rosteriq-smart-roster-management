import { cellOf } from './core.js';

// Backup recommendations for a coverage gap. Candidates are employees on a weekly off that day,
// so using them can never create a new gap. They earn a comp-off. Ranked by closeness to the work.
export function suggestFixes(ctx, roster, issue) {
  if (issue.type !== 'coverage') return [];
  const p = ctx.procById.get(issue.processId);
  const staff = ctx.byProc.get(p.id) || [];
  const pod = ctx.empById.get(staff[0])?.podId;
  return ctx.employees
    .filter((e) => !staff.includes(e.id) && cellOf(roster, e.id, issue.date).s === 'WO')
    .map((e) => {
      const mine = (ctx.byEmp.get(e.id) || []).map((id) => ctx.procById.get(id));
      let score = 1; const why = ['on weekly off that day (earns a comp-off)'];
      if (e.podId === pod) { score += 3; why.push('same pod'); }
      if (mine.some((x) => x.name === p.name)) { score += 2; why.push(`knows ${p.name}`); }
      if (mine.some((x) => x.brandId === p.brandId)) { score += 4; why.push('same brand'); }
      return { employeeId: e.id, name: e.name, score, reason: why.join(', ') };
    })
    .sort((a, b) => b.score - a.score).slice(0, 3);
}
