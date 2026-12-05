import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from './api';
import { helpers } from './lib';
import Dashboard from './components/Dashboard';
import Roster from './components/Roster';
import Issues from './components/Issues';
import Changes from './components/Changes';
import Rules from './components/Rules';
import Team from './components/Team';

const TABS = [['dash', 'Dashboard'], ['roster', 'Roster'], ['cov', 'Coverage'], ['issues', 'Issues'], ['change', 'Changes and what-if'], ['rules', 'Rules'], ['team', 'Team']];

const Cov = (p) => <Roster {...p} mode="cov" />;

export default function App() {
  const [month, setMonth] = useState('2026-12');
  const [tab, setTab] = useState('dash');
  const [st, setSt] = useState(null);
  const [error, setError] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [ui, setUi] = useState({ view: 'company', sel: '', sev: '', hl: null });
  const [prefill, setPrefill] = useState(null);

  const toast = useCallback((m) => { setToastMsg(m); clearTimeout(toast.h); toast.h = setTimeout(() => setToastMsg(''), 3200); }, []);
  const load = useCallback(async () => {
    try { setSt(await api('/api/state?month=' + month)); setError(''); } catch (e) { setError(e.message); }
  }, [month]);
  useEffect(() => { load(); }, [load]);

  // Runs an API action, refreshes state, shows a toast.
  const act = useCallback(async (fn, msg) => {
    try { const r = await fn(); await load(); if (msg) toast(typeof msg === 'function' ? msg(r) : msg); return r; }
    catch (e) { toast('Error: ' + e.message); }
  }, [load, toast]);

  const H = useMemo(() => (st ? helpers(st) : null), [st]);
  const generate = () => act(() => api('/api/roster/generate', { method: 'POST', body: { month } }), 'Roster generated. Review the Issues tab for conflicts.');
  const toggleTheme = () => { const r = document.documentElement; const dark = (r.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark'; r.dataset.theme = dark ? 'light' : 'dark'; };
  const P = { st, H, month, ui, setUi, act, toast, setTab, prefill, setPrefill, generate, load };
  const errors = st?.issues.filter((i) => i.severity === 'ERROR').length || 0;
  const Page = { dash: Dashboard, roster: Roster, cov: Cov, issues: Issues, change: Changes, rules: Rules, team: Team }[tab];

  return (
    <>
      <header>
        <div className="lg"><span>📅</span><div><b>RosterIQ</b><small>Smart Roster Management System</small></div></div>
        <div className="hc">
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Roster month" />
          <button className="bt" onClick={generate}>⚡ Generate roster</button>
          <button className="bt" onClick={toggleTheme}>◐ Theme</button>
        </div>
      </header>
      <nav>{TABS.map(([k, l]) => (
        <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{k === 'issues' && errors ? <i className="bdg">{errors}</i> : null}</button>
      ))}</nav>
      {error && <div className="err">Cannot reach the API: {error}. Check that the server is running and VITE_API_URL is set.</div>}
      {st && H && (
        <AnimatePresence mode="wait">
          <motion.section key={tab} className="pg" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            {!st.roster && tab !== 'rules' && tab !== 'team'
              ? <div className="cd"><h3>No roster for {month} yet</h3><p>Generate one to see coverage, conflicts and schedules.</p><button className="btn" onClick={generate}>⚡ Generate roster</button></div>
              : <Page {...P} />}
          </motion.section>
        </AnimatePresence>
      )}
      {!st && !error && <div className="pg">Loading…</div>}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}
