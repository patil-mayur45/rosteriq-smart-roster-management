import { useState } from 'react';
import { api } from '../api';
import { CAL } from '../lib';

export default function Team({ st, H, act }) {
  const { employees, pods, brands, processes, assignments } = st.data;
  const [emp, setEmp] = useState({ name: '', podId: pods[0]?.id }), [brand, setBrand] = useState(''), [asg, setAsg] = useState({ employeeId: employees[0]?.id, processId: processes[0]?.id });
  const post = (path, body, msg) => act(() => api(path, { method: 'POST', body }), msg);
  const addBrand = async () => { if (!brand.trim()) return; const b = await api('/api/data/brands', { method: 'POST', body: { name: brand } }); await post('/api/data/processes', { brandId: b.id, name: 'CS', calendar: 'EXCEPT_SUN_HOLIDAYS', minStaff: 1, dayOverrides: {}, dateOverrides: {} }, 'Brand added with a CS process. Assign staff, then regenerate.'); setBrand(''); };
  return (
    <>
      <div className="bar"><input placeholder="New employee name" value={emp.name} onChange={(e) => setEmp({ ...emp, name: e.target.value })} />
        <select value={emp.podId} onChange={(e) => setEmp({ ...emp, podId: e.target.value })}>{pods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <button className="btn" onClick={() => emp.name.trim() && post('/api/data/employees', { name: emp.name, podId: emp.podId, preferredWeekOff: 0 }, 'Employee added. Regenerate to include them.')}>Add employee</button>
        <input placeholder="New brand" value={brand} onChange={(e) => setBrand(e.target.value)} /><button className="btn" onClick={addBrand}>Add brand</button></div>
      <div className="bar"><select value={asg.employeeId} onChange={(e) => setAsg({ ...asg, employeeId: e.target.value })}>{employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
        <select value={asg.processId} onChange={(e) => setAsg({ ...asg, processId: e.target.value })}>{processes.map((p) => <option key={p.id} value={p.id}>{H.pn(p.id)}</option>)}</select>
        <button className="btn" onClick={() => !assignments.some((a) => a.employeeId === asg.employeeId && a.processId === asg.processId) && post('/api/data/assignments', asg, 'Assigned')}>Assign</button></div>
      <div className="row">{brands.map((b) => (
        <div className="cd" key={b.id}><h3>{b.name} <small>{new Set(assignments.filter((a) => H.proc.get(a.processId)?.brandId === b.id).map((a) => a.employeeId)).size} employee(s)</small>
          <button className="chip" title="Delete brand" onClick={() => act(() => api('/api/data/brands/' + b.id, { method: 'DELETE' }), 'Brand removed')}>×</button></h3>
          {processes.filter((p) => p.brandId === b.id).map((p) => <div key={p.id}><b>{p.name}</b> <small>{CAL[p.calendar]}, min {p.minStaff}</small><br />
            {assignments.filter((a) => a.processId === p.id).map((a) => <span className="chip" key={a.id}>{H.en(a.employeeId)}<button onClick={() => act(() => api('/api/data/assignments/' + a.id, { method: 'DELETE' }), 'Assignment removed')}>×</button></span>)}
            {!H.staffOf(p.id).length && <small className="no">Unstaffed</small>}</div>)}
        </div>))}</div>
    </>
  );
}
