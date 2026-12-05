import { DAY, dowOf, required, available, cellOf } from './core.js';

const fd = (d) => { const x = new Date(d + 'T00:00:00Z'); return `${x.getUTCDate()} ${x.toLocaleString('en', { month: 'short', timeZone: 'UTC' })}`; };
const LBL = { W: 'working', WO: 'weekly off', L: 'leave', C: 'comp-off', H: 'holiday' };
const mk = (i) => ({ ...i, id: [i.severity, i.type, i.processId || '', i.employeeId || '', i.date].join('|') });

// Returns every conflict with a plain-English explanation.
// ERROR = mandatory client coverage, WARNING = rule breach, INFO = preference not honoured.
export function validateRoster(ctx, roster) {
  const issues = [];
  for (const p of ctx.processes) {
    const staff = ctx.byProc.get(p.id) || [];
    for (const d of ctx.days) {
      const need = required(ctx, p, d);
      if (!need) continue;
      const has = available(ctx, roster, p, d);
      if (has >= need) continue;
      const who = staff.map((e) => `${ctx.empById.get(e).name} (${LBL[cellOf(roster, e, d).s]})`).join(', ') || 'nobody assigned';
      issues.push(mk({
        severity: 'ERROR', type: 'coverage', processId: p.id, date: d,
        message: `${ctx.brandName(p.id)} – ${p.name} ${has ? 'is understaffed' : 'has no coverage'} on ${fd(d)} (${DAY[dowOf(d)]}): needs ${need}, has ${has}. Assigned: ${who}.`,
      }));
    }
  }
  for (const e of ctx.employees) {
    let run = 0;
    for (const d of ctx.days) {
      if (cellOf(roster, e.id, d).s === 'W') {
        if (++run === ctx.maxC + 1) issues.push(mk({ severity: 'WARNING', type: 'consecutive', employeeId: e.id, date: d, message: `${e.name} works more than ${ctx.maxC} days in a row (from ${fd(d)}).` }));
      } else run = 0;
    }
    let missed = 0;
    for (const w of ctx.weeks) {
      const off = w.filter((d) => ['WO', 'H', 'L', 'C'].includes(cellOf(roster, e.id, d).s));
      if (!off.length) issues.push(mk({ severity: 'WARNING', type: 'no-off', employeeId: e.id, date: w[0], message: `${e.name} has no day off in the week of ${fd(w[0])}.` }));
      const wo = w.filter((d) => cellOf(roster, e.id, d).s === 'WO');
      if (wo.length && !wo.some((d) => dowOf(d) === e.preferredWeekOff)) missed++;
    }
    if (missed && (ctx.byEmp.get(e.id) || []).length) {
      issues.push(mk({ severity: 'INFO', type: 'preference', employeeId: e.id, date: ctx.days[0], message: `${e.name}: preferred off day (${DAY[e.preferredWeekOff]}) not honoured in ${missed} week(s). Client coverage is mandatory and wins over preferences.` }));
    }
  }
  return issues;
}

// processId -> date -> [required, available] for the coverage heat grid
export function coverageGrid(ctx, roster) {
  const grid = {}; let total = 0, ok = 0;
  for (const p of ctx.processes) {
    grid[p.id] = {};
    for (const d of ctx.days) {
      const need = required(ctx, p, d), has = available(ctx, roster, p, d);
      grid[p.id][d] = [need, has];
      if (need) { total++; if (has >= need) ok++; }
    }
  }
  return { total, ok, grid };
}
