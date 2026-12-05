# RosterIQ – Smart Roster Management System

A MERN application that helps an operations manager plan, generate, validate and manage monthly rosters for 30+ employees across many brands, processes and pods. Built for the Datastraw Tech Internship assessment.

**Live app:** `<your Vercel URL>`  |  **API:** `<your Render URL>`

## Features
- **Central database** (MongoDB): employees, pods and pod leads, brands, processes, assignments, holidays, leaves and comp-offs. Everything is editable in the UI, no code changes needed.
- **Configurable working rules** per process: 365 days, daily except holidays, or Sundays and holidays off. Minimum staff, weekday overrides and date overrides.
- **Roster generation** for any month: respects calendars, leaves, comp-offs and holidays, protects mandatory coverage, spreads weekly offs fairly and honours preferred off days when coverage allows.
- **Conflict detection** before publishing: errors (mandatory coverage), warnings (rule breaches) and info (preferences), each explained in plain English with ranked backup suggestions and one-click apply.
- **Views**: company, pod, brand, process and employee, plus a coverage heat grid (required vs available per process per day).
- **Manual editing** with instant validation, and a **what-if panel** that previews the impact of a leave on every brand before applying it.
- **Approval workflow** (Draft, Pod lead review, Published). Publishing with errors needs a written override reason, logged in the audit log.
- CSV export, dark mode, responsive layout, animated dashboard.

## Architecture
```mermaid
flowchart LR
  UI[React + Vite client] -->|REST /api| API[Express API]
  API --> SCH[scheduler/ pure functions]
  API --> DB[(MongoDB Atlas)]
  SCH --- C[core.js calendar rules]
  SCH --- G[generateRoster.js]
  SCH --- V[validateRoster.js]
  SCH --- S[suggestFixes.js]
  SCH --- R[roster.js incremental edits + what-if]
```
The scheduling brain (`server/src/scheduler/`) is pure JavaScript with no database or HTTP code, so it is fast to test. The API loads data, calls the scheduler and returns one `state` object that the UI renders.

## Folder structure
```
server/  src/models.js  src/routes.js  src/seedData.js  src/seed.js  src/index.js
         src/scheduler/{core,generateRoster,validateRoster,suggestFixes,roster}.js
         tests/scheduler.test.js
client/  src/App.jsx  src/api.js  src/lib.js  src/components/{Dashboard,Roster,Issues,Changes,Rules,Team}.jsx
docs/    SUBMISSION.md
```

## Local setup
Requirements: Node 18+ and a free MongoDB Atlas cluster.
```bash
# 1. API
cd server
cp .env.example .env        # paste your MONGODB_URI
npm install
npm run dev                 # demo data loads automatically on first start

# 2. Client (new terminal)
cd client
npm install
npm run dev                 # opens http://localhost:5173
```
Run the scheduler tests: `cd server && npm test` (8 tests: calendar rules, single-resource brand, 3-employee brand, shared process, leave gap, insufficient staffing, full demo dataset).

## Deployment
1. **MongoDB Atlas:** create a free cluster, add a database user, allow network access (0.0.0.0/0 for the demo) and copy the connection string.
2. **Render (API):** New Web Service from your GitHub repo, root directory `server`, build `npm install`, start `npm start`. Environment: `MONGODB_URI`, `CLIENT_ORIGIN` (your Vercel URL). Demo data loads on first boot.
3. **Vercel (client):** import the repo, root directory `client`, framework Vite. Environment: `VITE_API_URL` = your Render URL (no trailing slash).
4. Open the Vercel URL. Render free instances sleep, so the first request may take about 30 seconds.

## Assumptions (all editable in the app)
- One weekly off per full week (Monday to Sunday). A closed day (Sunday or public holiday for that employee's processes) counts as that week off. Edge weeks shorter than 6 days get none.
- Maximum 6 consecutive working days (Rules tab).
- A leave, comp-off or holiday in a week also counts as that week's off.
- Mandatory client coverage always beats preferred off days.
- Backup suggestions only use employees already on a weekly off that day, so using them cannot create a new gap. They earn a comp-off.
- Craftly is intentionally a 7-day brand with a single owner, so the demo shows an unsolvable conflict that is flagged, never hidden.
- Shifts are not modelled (one working day = one status per employee). Roster cells are stored in one Roster document per month.

## Demo walkthrough (3 to 5 minutes)
1. Dashboard: 34 employees, 25 brands (20 single-owner = 80%), coverage ring, issues.
2. Click **Generate roster**, then open **Roster** and switch between Company, Pod, Brand, Process and Employee views.
3. **Coverage** tab: show a 365-day brand versus a Sundays-off brand.
4. **Issues**: show the Craftly conflict, its explanation and a backup suggestion, then **Apply fix**.
5. **Dashboard, Single-owner brand on leave**: the preview shows the GAP, apply it, then see the new error and backups.
6. **1 of 3 unavailable**: the preview shows the remaining two still meet minimum staff.
7. **Rules**: change a calendar or min staff and watch coverage re-validate. Show the publish block and override reason.

## Tell Us How You Think
**1. How did you model employees, brands, processes, pods and their relationships?**
A brand has many processes (CS, ACC, NDR, Retention). A process owns the operating rules: calendar type, minimum staff, weekday and date overrides. Employees belong to one pod (one is the pod lead) and are linked to processes through an Assignment collection. This many-to-many link covers every case: one owner on all processes of a brand, different employees on different processes, several employees on one process, and one employee on several brands. The brand operating calendar (Process) is kept separate from the employee schedule (roster cells).

**2. How does your system generate a roster and check constraints?**
It first fills fixed items (leaves, comp-offs, days when all of an employee's processes are closed). Then, for each full week, each employee picks a weekly off. Employees with the fewest co-workers choose first. Every candidate day is scored by coverage shortage across all processes the employee covers (heavily penalised), then by preferred day, then by how many people are already off that day (fairness). Finally `validateRoster` counts working staff per process per day against the requirement and reports every shortfall. The validator is the single source of truth, so manual edits are checked by exactly the same code.

**3. How did you handle single-resource brands versus brands with multiple employees?**
They use the same model, just different numbers of assignments. For a single owner, the only way a weekly off is safe is a day when every process of the brand is closed (for example Sunday), so the generator naturally gives that day. For multi-employee brands the generator checks that the remaining colleagues still meet the minimum, and spreads offs so staff do not choose the same day.

**4. What happens when an employee who manages all processes of a brand is unavailable on a required day?**
The what-if preview shows each affected process as a GAP before anything is saved. If applied, the validator raises an ERROR per process naming the brand, process, date and the reason, and the Issues tab proposes ranked backups (same brand, same process, same pod, on a weekly off that day). The manager applies one with a click, or decides to change the client rule.

**5. How does it handle conflicting requirements or insufficient staffing?**
It never silently produces a valid-looking roster. Mandatory requirements win over preferences, unsolvable days are left visible as errors with an explanation, and publishing is blocked unless the manager types an override reason that goes to the audit log.

**6. What is automated and what stays under human control?**
Automated: calendar logic, weekly-off selection, validation, impact preview, backup ranking. Human: approving leaves, applying a backup, editing cells, changing client rules and publishing. Backups change someone's off day, so a person must approve them.

**7. If the company doubled its team and brand count?**
Move validation to indexed per-month roster entries (a RosterEntry collection) instead of one document, cache coverage per process, and run generation in a background job. Replace the greedy generator with a constraint solver (for example OR-Tools CP-SAT) that optimises fairness and preferences globally, and add authentication with roles for pod leads and managers.

**8. One more week?**
Shift patterns and per-brand time windows, automatic repair suggestions that move whole weekly offs, plan comparison (Plan A vs B), notifications when a published roster changes, undo/redo, and an end-to-end test suite for the API.

## Approach note
RosterIQ models brands, processes, pods and assignments in MongoDB and keeps all scheduling logic in pure, tested functions that generate rosters while protecting mandatory client coverage. A single validator explains every gap and suggests backups, so generated and manually edited rosters are checked the same way. The manager stays in control of approvals and publishing.
