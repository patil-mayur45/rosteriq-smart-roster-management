export const D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const LBL = { W: 'Working', WO: 'Weekly off', L: 'Leave', C: 'Comp-off', H: 'Holiday' };
export const CAL = { ALL_365: '365 days (incl. Sun and holidays)', EXCEPT_HOLIDAYS: 'Daily, holidays off', EXCEPT_SUN_HOLIDAYS: 'Sundays and holidays off' };
export const dowOf = (d) => new Date(d + 'T00:00:00Z').getUTCDay();
export const fd = (d) => { const x = new Date(d + 'T00:00:00Z'); return `${x.getUTCDate()} ${x.toLocaleString('en', { month: 'short', timeZone: 'UTC' })}`; };
export const cellOf = (roster, e, d) => roster?.cells[e + '|' + d] || { s: 'W' };

// Lookup helpers built from the API state
export function helpers(st) {
  const { employees, brands, processes, assignments, pods, holidays } = st.data;
  const emp = new Map(employees.map((e) => [e.id, e])), brand = new Map(brands.map((b) => [b.id, b])), proc = new Map(processes.map((p) => [p.id, p]));
  const hol = new Map(holidays.map((h) => [h.date, h.name]));
  return {
    emp, brand, proc, hol,
    en: (id) => emp.get(id)?.name ?? '?',
    bn: (id) => brand.get(id)?.name ?? '?',
    pn: (pid) => `${brand.get(proc.get(pid)?.brandId)?.name ?? '?'} – ${proc.get(pid)?.name ?? '?'}`,
    podName: (id) => pods.find((p) => p.id === id)?.name ?? '',
    procsOf: (eid) => assignments.filter((a) => a.employeeId === eid).map((a) => proc.get(a.processId)).filter(Boolean),
    staffOf: (pid) => assignments.filter((a) => a.processId === pid).map((a) => a.employeeId),
  };
}
