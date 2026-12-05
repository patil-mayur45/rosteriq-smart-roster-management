import { useEffect, useState } from 'react';
import { api } from '../api';
import { D, dowOf, fd } from '../lib';

export default function Changes({ st, H, month, act, prefill, setPrefill, setUi, ui, setTab }) {
  const [f, setF] = useState(prefill || { employeeId: st.data.employees[0].id, date: st.days[0], status: 'L' });
  const [pv, setPv] = useState(null);
  useEffect(() => { if (prefill) { setF(prefill); setPrefill(null); } }, [prefill, setPrefill]);
  useEffect(() => { let off = false; api('/api/preview', { method: 'POST', body: { month, ...f } }).then((r) => !off && setPv(r)).catch(() => {}); return () => { off = true; }; }, [f, month]);
  const apply = async () => {
    const pid = H.procsOf(f.employeeId)[0]?.id;
    await act(() => api('/api/roster/cell', { method: 'PUT', body: { month, ...f } }), (r) => (r.newErrors ? `⚠ ${r.newErrors} new coverage gap(s). See suggested backups.` : 'Applied: coverage maintained'));
    setUi({ ...ui, sev: 'ERROR', hl: pid ? { date: f.date, processId: pid } : null }); setTab('issues');
  };
  return (
    <div className="cd"><h3>Leave / availability change (what-if)</h3>
      <p><small>Preview the impact on every brand the employee covers before applying. Only the affected cell changes; the roster is not rebuilt.</small></p>
      <div className="bar">
        <select value={f.employeeId} onChange={(e) => setF({ ...f, employeeId: e.target.value })}>{st.data.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
        <select value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })}>{st.days.map((d) => <option key={d} value={d}>{fd(d)} {D[dowOf(d)]}</option>)}</select>
        <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="L">Leave</option><option value="C">Comp-off</option></select>
        <button className="btn" onClick={apply}>Apply change</button>
      </div>
      <div className="pv"><b>Impact preview: {H.en(f.employeeId)} on {fd(f.date)} ({D[dowOf(f.date)]})</b>
        {pv?.lines.map((l) => <div key={l.processId} className={l.need ? (l.ok ? 'ok' : 'no') : ''}>{l.need ? (l.ok ? '✔' : '✖') : '•'} {l.label}: {l.need ? `needs ${l.need}, remaining team has ${l.has} ${l.ok ? '(coverage maintained)' : '(GAP)'}` : 'not operating that day'}</div>)}
        {pv && !pv.lines.length && <div>No processes assigned</div>}
      </div>
    </div>
  );
}
