import { useState } from 'react';
import { api } from '../api';
import { D, LBL, CAL, dowOf, fd, cellOf } from '../lib';

export function useVisible({ st, ui }) {
  const { view, sel } = ui, { employees, assignments, processes } = st.data;
  const emps = view === 'pod' ? employees.filter((e) => e.podId === sel)
    : view === 'brand' ? employees.filter((e) => assignments.some((a) => a.employeeId === e.id && processes.find((p) => p.id === a.processId)?.brandId === sel))
    : view === 'process' ? employees.filter((e) => assignments.some((a) => a.employeeId === e.id && a.processId === sel))
    : view === 'employee' ? employees.filter((e) => e.id === sel) : employees;
  const ids = new Set(assignments.filter((a) => emps.some((e) => e.id === a.employeeId)).map((a) => a.processId));
  const procs = view === 'brand' ? processes.filter((p) => p.brandId === sel) : view === 'process' ? processes.filter((p) => p.id === sel) : processes.filter((p) => ids.has(p.id));
  return { emps, procs };
}

function ViewSelect({ st, ui, setUi }) {
  const { pods, brands, processes, employees } = st.data;
  const opts = { pod: pods.map((x) => [x.id, x.name]), brand: brands.map((x) => [x.id, x.name]), process: processes.map((p) => [p.id, `${brands.find((b) => b.id === p.brandId)?.name} – ${p.name}`]), employee: employees.map((x) => [x.id, x.name]) }[ui.view];
  return <>
    <select value={ui.view} onChange={(e) => { const v = e.target.value; const first = { pod: st.data.pods, brand: st.data.brands, process: st.data.processes, employee: st.data.employees }[v]?.[0]?.id || ''; setUi({ ...ui, view: v, sel: first }); }}>
      {['company', 'pod', 'brand', 'process', 'employee'].map((x) => <option key={x} value={x}>{x[0].toUpperCase() + x.slice(1)} view</option>)}
    </select>
    {opts && <select value={ui.sel} onChange={(e) => setUi({ ...ui, sel: e.target.value })}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
  </>;
}

const Head = ({ days, st, ui, H }) => days.map((d) => <th key={d} className={`${dowOf(d) === 0 ? 'su' : ''} ${H.hol.has(d) ? 'ho' : ''} ${ui.hl?.date === d ? 'hl' : ''}`} title={H.hol.get(d) || D[dowOf(d)]}>{+d.slice(8)}<br />{D[dowOf(d)][0]}</th>);

export default function Roster(P) {
  const { st, H, ui, setUi, act, month, mode } = P;
  const [menu, setMenu] = useState(null);
  const { emps, procs } = useVisible(P);
  const days = st.days;
  const setCell = (employeeId, date, status) => { setMenu(null); act(() => api('/api/roster/cell', { method: 'PUT', body: { month, employeeId, date, status } }), (r) => (r.newErrors ? `⚠ ${r.newErrors} new coverage gap(s) created` : 'Change validated: no new gaps')); };
  const csv = () => {
    const text = 'Employee,Pod,' + days.join(',') + '\n' + emps.map((e) => [e.name, H.podName(e.podId), ...days.map((d) => cellOf(st.roster, e.id, d).s)].join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = `roster-${month}.csv`; a.click();
  };
  return (
    <div onClick={() => setMenu(null)}>
      <div className="bar"><ViewSelect {...{ st, ui, setUi }} />{mode !== 'cov' && <button className="btn g" onClick={csv}>Export CSV</button>}</div>
      {mode === 'cov' ? <>
        <div className="gw"><table className="g"><thead><tr><th className="n">Process (min)</th><Head {...{ days, st, ui, H }} /></tr></thead><tbody>
          {procs.map((p) => <tr key={p.id}><th className="n">{H.pn(p.id)}<small>{CAL[p.calendar]} · min {p.minStaff}</small></th>
            {days.map((d) => { const [need, has] = st.coverage.grid[p.id][d]; return need ? <td key={d} className={`c ${has >= need ? 'sW' : 'sG'}`} title={`needs ${need}, has ${has}`}>{has >= need ? has : `${has}/${need}`}</td> : <td key={d} className="c sN">–</td>; })}</tr>)}
        </tbody></table></div>
        <div className="lgd"><span className="sW">Covered (staff count)</span><span className="sG">Gap (has/needs)</span><span className="sN">Not operating</span></div>
      </> : <>
        <div className="gw"><table className="g"><thead><tr><th className="n">Employee</th><Head {...{ days, st, ui, H }} /><th>W</th></tr></thead><tbody>
          {emps.map((e) => { let w = 0; return <tr key={e.id}><th className="n">{e.name}<small>{H.podName(e.podId)}{e.isPodLead ? ' · Pod lead' : ''}</small></th>
            {days.map((d) => { const c = cellOf(st.roster, e.id, d); if (c.s === 'W') w++; const hit = ui.hl?.date === d && st.data.assignments.some((a) => a.employeeId === e.id && a.processId === ui.hl.processId);
              return <td key={d} className={`c s${c.s}${c.manual ? ' mn' : ''}${hit ? ' hit' : ''}`} title={`${e.name} · ${LBL[c.s]}`} onClick={(ev) => { ev.stopPropagation(); setMenu({ x: Math.min(ev.clientX, innerWidth - 170), y: ev.clientY, e, d }); }}>{c.s === 'W' ? '' : c.s}</td>; })}
            <th>{w}</th></tr>; })}
        </tbody></table></div>
        <div className="lgd">{Object.keys(LBL).map((s) => <span key={s} className={`s${s}`}>{s} = {LBL[s]}</span>)}</div>
        <small>Click any cell to edit. Every change is validated instantly. Outlined cells are manual edits.</small>
      </>}
      {menu && <div className="menu" style={{ left: menu.x, top: menu.y }}><b>{menu.e.name} · {fd(menu.d)}</b>{Object.keys(LBL).map((s) => <button key={s} onClick={() => setCell(menu.e.id, menu.d, s)}>{LBL[s]}</button>)}</div>}
    </div>
  );
}
