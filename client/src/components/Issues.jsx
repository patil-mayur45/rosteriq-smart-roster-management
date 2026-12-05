import { api } from '../api';

export default function Issues({ st, H, ui, setUi, act, month, setTab }) {
  const list = st.issues.filter((i) => !ui.sev || i.severity === ui.sev);
  const fix = (s, i) => act(() => api('/api/roster/fix', { method: 'POST', body: { month, employeeId: s.employeeId, date: i.date, processId: i.processId } }), 'Backup applied and roster re-validated');
  const show = (i) => { setUi({ ...ui, view: 'process', sel: i.processId, hl: { date: i.date, processId: i.processId } }); setTab('roster'); };
  return (
    <>
      <div className="bar">{['', 'ERROR', 'WARNING', 'INFO'].map((s) => <button key={s} className={`btn ${ui.sev === s ? '' : 'g'}`} onClick={() => setUi({ ...ui, sev: s })}>{s || 'All'} ({st.issues.filter((i) => !s || i.severity === s).length})</button>)}</div>
      {list.slice(0, 100).map((i) => (
        <div key={i.id} className={`cd is ${i.severity}`}>
          <b>{i.severity}</b> · {i.type === 'coverage' ? 'Mandatory coverage' : i.type === 'preference' ? 'Preference' : 'Rule'}<br />{i.message}
          {i.type === 'coverage' && <>
            <div className="sg">{i.suggestions.length ? i.suggestions.map((s) => <div key={s.employeeId}><b>{s.name}</b> (score {s.score})<br />{s.reason}<br /><button className="btn t" onClick={() => fix(s, i)}>Apply fix</button></div>) : <small>No backup available. Needs a manager decision: add a resource or change the client rule.</small>}</div>
            <br /><button className="btn g" onClick={() => show(i)}>Show in roster</button>
          </>}
        </div>
      ))}
      {!list.length && <div className="cd">🎉 Nothing here</div>}
    </>
  );
}
