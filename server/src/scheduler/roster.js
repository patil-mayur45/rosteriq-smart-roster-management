import { required, available } from './core.js';
import { validateRoster } from './validateRoster.js';

// Incremental edits: only the touched cell changes, then the caller re-validates. No full rebuild.
export function setCell(r, employeeId, date, status) {
  const covers = status === 'W' ? r.covers || [] : (r.covers || []).filter((c) => !(c.employeeId === employeeId && c.date === date));
  return { ...r, covers, cells: { ...r.cells, [employeeId + '|' + date]: { s: status, manual: true } } };
}

export function applyFix(r, employeeId, date, processId) {
  return { ...r, cells: { ...r.cells, [employeeId + '|' + date]: { s: 'W', manual: true } }, covers: [...(r.covers || []), { processId, date, employeeId }] };
}

// What-if: shows, per process the employee covers, whether the remaining team still meets the requirement.
export function previewChange(ctx, r, employeeId, date, status) {
  const before = new Set(validateRoster(ctx, r).filter((i) => i.severity === 'ERROR').map((i) => i.id));
  const next = setCell(r, employeeId, date, status);
  const newErrors = validateRoster(ctx, next).filter((i) => i.severity === 'ERROR' && !before.has(i.id));
  const lines = (ctx.byEmp.get(employeeId) || []).map((pid) => {
    const p = ctx.procById.get(pid), need = required(ctx, p, date), has = available(ctx, next, p, date);
    return { processId: pid, label: `${ctx.brandName(pid)} – ${p.name}`, need, has, ok: has >= need };
  });
  return { lines, newErrors };
}
