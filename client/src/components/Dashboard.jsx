import { useEffect, useState } from 'react';
import { api } from '../api';
import { LBL, fd, dowOf, cellOf } from '../lib';

function Count({ n }) {
  const [v, setV] = useState(0);
  useEffect(() => { const s = performance.now(); let raf; const f = (t) => { const p = Math.min(1, (t - s) / 700); setV(Math.round(n * p)); if (p < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [n]);
  return <h2>{v}</h2>;
}

export default function Dashboard({ st, H, month, act, toast, setTab, setPrefill, setUi }) {
  const [reason, setReason] = useState('');
  const sev = (s) => st.issues.filter((i) => i.severity === s);
  const er = sev('ERROR'), wa = sev('WARNING'), inf = sev('INFO');
  const { total, ok } = st.coverage, pc = total ? Math.round((100 * ok) / total) : 100;
  const risk = {}; er.forEach((i) => { const b = H.bn(H.proc.get(i.processId).brandId); risk[b] = (risk[b] || 0) + 1; });
  const mx = Math.max(1, er.length, wa.length, inf.length), status = st.roster.status;
  const advance = () => act(() => api('/api/roster/status', { method: 'POST', body: { month, reason } }), 'Status updated');
  const demo = (kind) => {
    const employeeId = kind === 1 ? 'emp-0' : 'emp-24', want = kind === 1 ? 1 : 3;
    const date = st.days.filter((d) => dowOf(d) === want && cellOf(st.roster, employeeId, d).s === 'W')[1];
    if (!date) return toast('No suitable day found');
    setPrefill({ employeeId, date, status: 'L' }); setTab('change');
  };
  return (
    <>
      <div className="st">{[['Employees', st.data.employees.length], ['Brands', st.data.brands.length], ['Processes', st.data.processes.length], ['Pods', st.data.pods.length]].map(([l, n]) => <div className="cd" key={l}><small>{l}</small><Count n={n} /></div>)}</div>
      <div className="row">
        <div className="cd"><h3>Coverage {month}</h3><div className="ring" style={{ '--p': pc }}><b>{pc}%</b></div><small>{ok} of {total} required process-days covered</small></div>
        <div className="cd"><h3>Issues</h3>{[['Errors', er, 'er'], ['Warnings', wa, 'wa'], ['Info', inf, 'in']].map(([l, a, c]) => <div className="br" key={l}><span>{l}</span><div><i className={c} style={{ width: `${(100 * a.length) / mx}%` }} /></div><b>{a.length}</b></div>)}<button className="btn g" onClick={() => setTab('issues')}>Open issues</button></div>
        <div className="cd"><h3>Approval workflow</h3>
          <div className="stp">{st.steps.map((s, i) => <span key={s} className={i <= status ? 'on' : ''}>{s}</span>)}</div>
          {status < 2 ? <>
            {status === 1 && er.length > 0 && <textarea style={{ width: '100%' }} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={`${er.length} errors remain. Reason to override and publish`} />}
            <button className="btn" onClick={advance}>Move to {st.steps[status + 1]}</button></> : <b className="ok">✔ Roster published</b>}
        </div>
      </div>
      <div className="row">
        <div className="cd"><h3>At-risk brands</h3>{Object.entries(risk).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([b, n]) => <div key={b}>{b}: <b className="no">{n} gap(s)</b></div>)}{!er.length && <span className="ok">No coverage gaps</span>}</div>
        <div className="cd"><h3>Planned leaves</h3>{st.data.leaves.map((l) => <div key={l.id}>{H.en(l.employeeId)} · {fd(l.date)} · {LBL[l.type]}</div>)}</div>
        <div className="cd"><h3>Quick demo</h3><p><small>See how a change after generation is handled.</small></p><button className="btn" onClick={() => demo(1)}>Single-owner brand on leave</button> <button className="btn t" onClick={() => demo(2)}>1 of 3 unavailable</button></div>
        <div className="cd"><h3>Audit log</h3>{st.log.slice(0, 6).map((l, i) => <div key={i}><small>{new Date(l.at).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}</small> {l.message}</div>)}</div>
      </div>
    </>
  );
}
