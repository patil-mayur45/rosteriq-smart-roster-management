import { useState } from 'react';
import { api } from '../api';
import { CAL } from '../lib';

const parse = (s) => { const o = {}; s.split(',').forEach((x) => { const [a, b] = x.split(':'); if (a !== '' && b != null && !isNaN(a) && !isNaN(b)) o[+a] = +b; }); return o; };
const show = (o) => Object.entries(o || {}).map((x) => x.join(':')).join(',');

export default function Rules({ st, H, act, month, generate }) {
  const [hol, setHol] = useState({ date: '', name: '' });
  const save = (id, body) => act(() => api('/api/data/processes/' + id, { method: 'PUT', body }), 'Rule saved and roster re-validated');
  const maxC = st.data.maxConsecutive;
  return (
    <>
      <div className="cd"><h3>Working rules per process</h3><div className="tw"><table className="t"><thead><tr><th>Brand</th><th>Process</th><th>Operating calendar</th><th>Min staff</th><th>Day overrides (day:min, 0 = Sun)</th><th>Staff</th></tr></thead><tbody>
        {st.data.processes.map((p) => <tr key={p.id}><td>{H.bn(p.brandId)}</td><td>{p.name}</td>
          <td><select value={p.calendar} onChange={(e) => save(p.id, { calendar: e.target.value })}>{Object.entries(CAL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
          <td><input type="number" min="0" max="9" defaultValue={p.minStaff} style={{ width: 60 }} onBlur={(e) => +e.target.value !== p.minStaff && save(p.id, { minStaff: +e.target.value })} /></td>
          <td><input defaultValue={show(p.dayOverrides)} style={{ width: 110 }} onBlur={(e) => save(p.id, { dayOverrides: parse(e.target.value) })} /></td>
          <td>{H.staffOf(p.id).length}</td></tr>)}
      </tbody></table></div></div><br />
      <div className="row">
        <div className="cd"><h3>Public holidays</h3>{st.data.holidays.map((h) => <div key={h.id}>{h.date} · {h.name} <button className="chip" onClick={() => act(() => api('/api/data/holidays/' + h.id, { method: 'DELETE' }), 'Holiday removed')}>×</button></div>)}
          <div className="bar"><input type="date" value={hol.date} onChange={(e) => setHol({ ...hol, date: e.target.value })} /><input placeholder="Name" value={hol.name} onChange={(e) => setHol({ ...hol, name: e.target.value })} />
            <button className="btn" onClick={() => hol.date && act(() => api('/api/data/holidays', { method: 'POST', body: { date: hol.date, name: hol.name || 'Holiday' } }), 'Holiday added. Regenerate to apply it to weekly offs.')}>Add</button></div></div>
        <div className="cd"><h3>Assumptions (editable)</h3><p>One weekly off per full week. A closed day (Sunday or holiday) counts as that week off. Edge weeks shorter than 6 days get none. Mandatory client coverage beats preferred off days.</p>
          Max consecutive working days: <input type="number" min="3" max="12" defaultValue={maxC} style={{ width: 60 }} onBlur={(e) => act(() => api('/api/settings', { method: 'PUT', body: { maxConsecutive: +e.target.value } }), 'Saved')} />
          <div className="bar" style={{ marginTop: 10 }}><button className="btn g" onClick={generate}>Regenerate {month}</button><button className="btn g" onClick={() => act(() => api('/api/seed/reset', { method: 'POST' }), 'Demo data reset')}>Reset demo data</button></div></div>
      </div>
    </>
  );
}
