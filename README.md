<div align="center">

# 📅 RosterIQ

### Smart Roster Management System

Generate, validate and manage monthly rosters for 30+ employees across brands, processes and pods. Every coverage gap is detected, explained and fixable before the roster is published.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Tests](https://img.shields.io/badge/scheduler%20tests-8%20passing-brightgreen)

**[Live App](https://YOUR-APP.vercel.app)** · **[API Health](https://YOUR-API.onrender.com/api/health)** · **[Demo Video](https://YOUR-VIDEO-LINK)**

*Built for the Datastraw Tech Internship Assessment*

</div>

---

## Table of Contents
1. [The Problem](#the-problem)
2. [Features](#features)
3. [Screenshots](#screenshots)
4. [Tech Stack](#tech-stack)
5. [Architecture](#architecture)
6. [Data Model](#data-model)
7. [How the Scheduling Works](#how-the-scheduling-works)
8. [Getting Started](#getting-started)
9. [Environment Variables](#environment-variables)
10. [API Reference](#api-reference)
11. [Testing](#testing)
12. [Deployment](#deployment)
13. [Sample Data](#sample-data)
14. [Assumptions](#assumptions)
15. [Demo Walkthrough](#demo-walkthrough)
16. [Tell Us How You Think](#tell-us-how-you-think)
17. [Limitations and Roadmap](#limitations-and-roadmap)
18. [Troubleshooting](#troubleshooting)
19. [Author](#author)

---

## The Problem

A customer experience and operations company runs support processes (Customer Support, Abandoned Cart Conversion, Retention, NDR and more) for many D2C brands. About 80% of brands are handled by a single employee. The rest have two or three people on different or shared processes. Employees are grouped into pods led by pod leads.

Each brand has its own operating calendar: some need coverage 365 days a year, some run every day except public holidays, and some are closed on Sundays and holidays. Every month the operations manager must build a roster that respects weekly offs, holidays, leaves and comp-offs **without leaving any brand uncovered**. One weekly off given to the wrong person can leave a whole brand with nobody working.

RosterIQ solves the scheduling problem itself. It does not just draw a calendar.

## Features

| Area | What it does |
|---|---|
| **Central database** | Employees, pods, pod leads, brands, processes, assignments, holidays, leaves and comp-offs. Add, edit and remove everything from the UI, with no code changes. |
| **Working rules** | Per process: 365 days, daily except holidays, or Sundays and holidays off. Minimum staff, weekday overrides and date overrides. |
| **Roster generation** | Pick any month and generate. Respects calendars, leaves, comp-offs and holidays, protects mandatory coverage, spreads weekly offs fairly and honours preferred off days when coverage allows. |
| **Conflict detection** | Errors (mandatory client coverage), warnings (rule breaches) and info (preferences), each explained in plain English. |
| **Backup suggestions** | Ranked candidates for every gap (same brand, same process, same pod) with one-click **Apply fix**. |
| **Five views** | Company, pod, brand, process and employee, plus a coverage heat grid showing required versus available staff per process per day. |
| **Manual editing** | Click any cell to change it. The roster is re-validated instantly and you are told if the edit created new gaps. |
| **What-if panel** | Preview the impact of a leave on every brand an employee covers **before** applying it. Only the changed cell is updated; the roster is never rebuilt. |
| **Approval workflow** | Draft, Pod lead review, Published. Publishing with open errors requires a written override reason, which is saved in the audit log. |
| **Extras** | CSV export, audit log, dark mode, animated dashboard, responsive layout, add or remove brands, employees and assignments dynamically. |

## Screenshots

> Add your screenshots to a `docs/screenshots/` folder and update the paths below.

| Dashboard | Roster grid |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Roster](docs/screenshots/roster.png) |

| Issues and backups | What-if preview |
|---|---|
| ![Issues](docs/screenshots/issues.png) | ![What-if](docs/screenshots/what-if.png) |

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Framer Motion, plain CSS with theme variables (light and dark) |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose (MongoDB Atlas) |
| Scheduling | Pure JavaScript modules with no database or HTTP code |
| Tests | Node built-in test runner |
| Hosting | Vercel (client), Render (API), MongoDB Atlas (database) |

## Architecture

```mermaid
flowchart LR
  UI["React + Vite client"] -->|"REST /api"| API["Express API"]
  API --> SCH["scheduler/ (pure functions)"]
  API --> DB[("MongoDB Atlas")]
  SCH --- C["core.js: calendar rules"]
  SCH --- G["generateRoster.js"]
  SCH --- V["validateRoster.js"]
  SCH --- S["suggestFixes.js"]
  SCH --- R["roster.js: edits and what-if"]
```

The scheduling brain lives in `server/src/scheduler/` and knows nothing about databases or HTTP, so it is fast and easy to test. The API loads data, calls the scheduler and returns a single `state` object that the UI renders. The same validator checks generated rosters, manual edits and what-if previews, so the rules can never drift apart.

### Project structure

```
rosteriq-smart-roster-management/
├── server/
│   ├── src/
│   │   ├── index.js            API entry point
│   │   ├── routes.js           REST endpoints
│   │   ├── models.js           Mongoose schemas
│   │   ├── seed.js, seedCli.js, seedData.js   Demo data
│   │   └── scheduler/
│   │       ├── core.js              Calendars, requirements, availability
│   │       ├── generateRoster.js    Roster generation
│   │       ├── validateRoster.js    Conflict detection, coverage grid
│   │       ├── suggestFixes.js      Backup recommendations
│   │       └── roster.js            Incremental edits and what-if
│   ├── tests/scheduler.test.js
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── App.jsx, api.js, lib.js, styles.css
│   │   └── components/  Dashboard, Roster, Issues, Changes, Rules, Team
│   └── .env.example
└── docs/
```

## Data Model

```mermaid
erDiagram
  POD ||--o{ EMPLOYEE : contains
  BRAND ||--o{ PROCESS : has
  EMPLOYEE ||--o{ ASSIGNMENT : works_on
  PROCESS ||--o{ ASSIGNMENT : staffed_by
  EMPLOYEE ||--o{ LEAVE : takes
  ROSTER ||--o{ CELL : holds
  POD { string name }
  EMPLOYEE { string name string podId bool isPodLead int preferredWeekOff }
  BRAND { string name }
  PROCESS { string name string calendar int minStaff object dayOverrides object dateOverrides }
  ASSIGNMENT { string employeeId string processId }
  LEAVE { string employeeId string date string type }
  HOLIDAY { string date string name }
  ROSTER { string month int status }
```

- **Assignment** is the many-to-many link between employees and processes. It covers every staffing pattern: one owner on all processes of a brand, different people on different processes, several people on one process, and one person on several brands.
- **Process** owns the operating calendar and coverage rules. This is deliberately separate from the **Roster**, which stores each employee's daily status (`W` working, `WO` weekly off, `L` leave, `C` comp-off, `H` holiday). That is the brand calendar versus employee schedule distinction the assignment asks for.
- A roster is stored as one document per month, with cells keyed `employeeId|YYYY-MM-DD`.

## How the Scheduling Works

**1. Operating calendar.** For each process and date, the system decides whether the process operates (`ALL_365`, `EXCEPT_HOLIDAYS` or `EXCEPT_SUN_HOLIDAYS`).

**2. Required staff.**
```
required = operating ? (date override ?? weekday override ?? minStaff) : 0
```

**3. Fixed items first.** Approved leaves and comp-offs are placed. Days when all of an employee's processes are closed become holidays or weekly offs automatically.

**4. Weekly offs.** For each full week, employees with the fewest co-workers choose first. Every candidate day gets a score:
```
score = coverageShortage x 1000        (mandatory, dominates everything)
      + (not preferred day ? 40 : 0)   (soft preference)
      + peopleAlreadyOff x 3           (fair spread across the team)
```
The lowest score wins. The shortage is summed across **every process the employee covers**, so a person on two brands is checked against both.

**5. Validation.** The validator counts working staff against the requirement for each process and day:

| Severity | Meaning | Examples |
|---|---|---|
| 🔴 ERROR | Mandatory client coverage | Nobody working, or fewer than the minimum |
| 🟠 WARNING | Rule breach | No weekly off in a week, more than 6 working days in a row |
| 🔵 INFO | Preference only | Preferred off day not honoured |

**6. Backups.** For each gap, candidates are employees on a weekly off that day, so using them cannot create a new gap. They are ranked by same brand (+4), same pod (+3) and same process name (+2), and they earn a comp-off.

**7. Incremental changes.** A leave or edit updates only the affected cell. The validator then re-runs and reports how many new gaps appeared.

**8. Publishing.** The roster cannot be published while errors exist unless the manager writes an override reason, which goes into the audit log.

## Getting Started

**Requirements:** Node.js 18 or newer, and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
# 1. Clone
git clone https://github.com/patil-mayur45/rosteriq-smart-roster-management.git
cd rosteriq-smart-roster-management

# 2. Start the API
cd server
cp .env.example .env         # Windows PowerShell: copy .env.example .env
# edit .env and paste your MONGODB_URI
npm install
npm run dev                  # demo data loads automatically on first start

# 3. Start the client (new terminal)
cd client
npm install
npm run dev                  # opens http://localhost:5173
```

When the API starts successfully you will see `RosterIQ API listening on :5000`. To reload the demo data later, run `npm run seed` in `server/` or use **Rules, Reset demo data** in the app.

## Environment Variables

**`server/.env`**

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB Atlas connection string. End it with `/rosteriq` to use a dedicated database. |
| `PORT` | No | API port. Default `5000`. |
| `CLIENT_ORIGIN` | No | Allowed frontend origin(s), comma separated. Empty allows all. |

**`client/.env`**

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | In production | Deployed API URL with no trailing slash. Leave empty locally because Vite proxies `/api` to port 5000. |

Never commit `.env`. It is already listed in `.gitignore`.

## API Reference

All routes are prefixed with `/api`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/state?month=YYYY-MM` | Everything the UI needs: data, roster, issues with suggestions, coverage grid, audit log |
| POST | `/roster/generate` | Generate a roster for `{ month }` |
| PUT | `/roster/cell` | Change one cell `{ month, employeeId, date, status }`. Returns the number of new gaps |
| POST | `/roster/fix` | Apply a backup `{ month, employeeId, date, processId }` |
| POST | `/roster/status` | Advance the approval step. Needs `{ reason }` if errors remain |
| POST | `/preview` | What-if impact of a leave or comp-off before applying it |
| PUT | `/settings` | Update `maxConsecutive` |
| POST | `/seed/reset` | Reload demo data |
| POST, PUT, DELETE | `/data/:collection[/:id]` | CRUD for `pods`, `employees`, `brands`, `processes`, `assignments`, `holidays`, `leaves`. Deletes cascade, for example removing a brand removes its processes and assignments |

## Testing

```bash
cd server
npm test
```

The 8 scheduler tests cover:
- Calendar rules (365 days, daily except holidays, Sundays and holidays off)
- A single-resource brand with a valid Sunday-off calendar
- A single-resource brand on a 7-day calendar, which is correctly flagged as unsolvable
- A 3-employee brand with minimum staff of 2
- A shared process between two employees on a 365-day calendar
- A leave that creates a gap, with the what-if preview and backup logic
- Insufficient staffing (minimum 3 with only 2 employees)
- The full demo dataset, including the 80% single-owner ratio

## Deployment

**1. MongoDB Atlas**
Create a free cluster, add a database user, and under **Network Access** allow your IP (or `0.0.0.0/0` for the demo). Copy the connection string and add `/rosteriq` as the database name.

**2. Render (API)**
New Web Service, connect your GitHub repo, then set:
- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`
- Environment: `MONGODB_URI`, `CLIENT_ORIGIN` (your Vercel URL)

Demo data loads on first boot. Free Render instances sleep when idle, so the first request can take about 30 seconds.

**3. Vercel (client)**
Import the repo, then set:
- Root directory: `client`
- Framework preset: Vite
- Environment: `VITE_API_URL` = your Render URL

Open the Vercel URL and the app should load with sample data.

## Sample Data

| | |
|---|---|
| Employees | 34 across 4 pods (Alpha, Bravo, Charlie, Delta), one pod lead each |
| Brands | 25 fictional D2C brands |
| Single-owner brands | 20 of 25 (80%): one employee handles every process |
| Multi-employee brands | 5 brands with 2 or 3 employees: separate processes, shared processes, and one employee on two brands |
| Processes | CS, ACC, NDR, Retention across all three calendar types |
| Special cases | A process requiring 2 people (Loom and Lane CS), a Sunday-only override, a 365-day shared process |
| Planned leaves | Sample leaves and a comp-off in December 2026 |
| Holidays | Diwali, Guru Nanak Jayanti, Christmas, New Year, Republic Day |

**Craftly** is intentionally a 7-day brand with a single owner. Nobody can cover it on that owner's weekly off, so the demo shows a real conflict that is flagged and explained instead of being hidden.

## Assumptions

All of these can be changed in the app (Rules tab) or in `server/src/seedData.js`.

- One weekly off per full Monday to Sunday week. A closed day (Sunday or public holiday for all of an employee's processes) counts as that week's off.
- Edge weeks with fewer than 6 days at the start or end of a month get no weekly off.
- A leave, comp-off or holiday inside a week also counts as that week's off.
- Maximum 6 consecutive working days.
- Mandatory client coverage always beats employee preferences.
- Backup suggestions only use employees who are already on a weekly off that day, and they earn a comp-off.
- Each employee has one status per day. Shifts and time windows are not modelled.

## Demo Walkthrough

A 3 to 5 minute script:

1. **Dashboard:** show 34 employees, 25 brands, the coverage ring and the issue counts.
2. Click **Generate roster**, then open **Roster** and switch between Company, Pod, Brand, Process and Employee views.
3. Open **Coverage** and compare a 365-day brand with a Sundays-off brand.
4. Open **Issues:** show the Craftly conflict, its explanation and the ranked backups, then click **Apply fix**.
5. Go back to the Dashboard and click **Single-owner brand on leave**. The preview shows the GAP. Apply it, then show the new error and suggested backups.
6. Click **1 of 3 unavailable**. The preview shows that the remaining two employees still meet the minimum.
7. Open **Rules**, change a calendar or minimum staff, and watch coverage re-validate. Then try to publish with errors to show the override reason.

## Tell Us How You Think

**1. How did you model employees, brands, processes, pods and their relationships?**
A brand has many processes. A process owns the operating rules: calendar type, minimum staff, weekday overrides and date overrides. Employees belong to one pod (one of whom is the lead) and are linked to processes through an Assignment collection. This many-to-many link covers every case: one owner on all processes of a brand, different employees on different processes, several employees on one process, and one employee on several brands. The brand operating calendar (Process) is kept separate from the employee schedule (roster cells).

**2. How does your system generate a roster and determine whether it satisfies the required constraints?**
It first places fixed items: leaves, comp-offs and days when all of an employee's processes are closed. Then each employee picks a weekly off for each full week, with the most constrained employees choosing first. Every candidate day is scored by coverage shortage across all the employee's processes (heavily penalised), then by preferred day, then by how many colleagues are already off (fairness). Finally `validateRoster` counts working staff per process per day against the requirement and reports every shortfall. The validator is the single source of truth, so generated rosters, manual edits and what-if previews are all judged by the same code.

**3. How did you handle the difference between single-resource brands and brands with multiple employees?**
They use the same model with different numbers of assignments. For a single owner, a weekly off is only safe on a day when every process of the brand is closed, such as Sunday, so the generator naturally picks it. For multi-employee brands, the generator checks that the remaining colleagues still meet the minimum and spreads weekly offs so people do not all pick the same day.

**4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?**
The what-if preview shows each affected process as a GAP before anything is saved. If the manager applies it anyway, the validator raises an ERROR per process naming the brand, process, date and reason, and the Issues tab proposes ranked backups. The manager applies one with a click or decides to change the client rule.

**5. How does your system handle conflicting requirements or insufficient staffing?**
It never silently produces a valid-looking roster. Mandatory requirements win over preferences, unsolvable days stay visible as errors with an explanation, and publishing is blocked unless the manager writes an override reason that is saved in the audit log.

**6. Which parts did you automate, and which did you leave under human control? Why?**
Automated: calendar logic, weekly-off selection, validation, impact preview and backup ranking. Human-controlled: approving leaves, applying a backup, editing cells, changing client rules and publishing. A backup changes a real person's day off, so a person should approve it.

**7. If the company doubled its team and brand count, what would you change?**
Store roster cells as indexed entries instead of one document per month, cache coverage per process and run generation as a background job. Replace the greedy generator with a constraint solver such as OR-Tools CP-SAT that optimises fairness and preferences globally. Add authentication with roles for pod leads and managers.

**8. If you had one additional week, what would you improve first?**
Shift patterns and time windows, plan comparison (Plan A versus Plan B), notifications when a published roster changes, undo and redo, a mobile agenda view for the roster, and end-to-end API tests.

## Limitations and Roadmap

Honest list of what this version does not do yet:

- [ ] No authentication or role-based access (anyone with the URL can edit)
- [ ] No shift or time-window modelling, only one status per day
- [ ] The generator is greedy, so it is fast but not globally optimal
- [ ] No undo or redo in the roster grid
- [ ] No notifications when a published roster changes
- [ ] No side-by-side comparison of alternative roster plans
- [ ] No end-to-end API tests (the scheduler has unit tests)

## Troubleshooting

| Problem | Fix |
|---|---|
| `MONGODB_URI is missing` | Create `server/.env` from `.env.example` and paste your connection string. |
| Cannot connect to MongoDB | In Atlas, open **Network Access** and allow your IP. Check the username and password. |
| Authentication failed | Special characters in the password must be URL-encoded (`@` becomes `%40`, `#` becomes `%23`). |
| "Cannot reach the API" in the browser | Start the API first. In production, check `VITE_API_URL` and `CLIENT_ORIGIN`. |
| Windows error: *An Application Control policy has blocked this file* (rollup) | Add `"overrides": { "rollup": "npm:@rollup/wasm-node" }` to `client/package.json`, delete `node_modules` and `package-lock.json`, then run `npm install` again. Details: Smart App Control blocks Rollup's native binary, and the WebAssembly build avoids it. |
| First request on Render is slow | Free instances sleep after inactivity. Wait about 30 seconds. |

## Author

**Mayur Patil**: Full Stack Web Developer

[LinkedIn](https://www.linkedin.com/in/mayur-patil-0a14a541b) · [GitHub](https://github.com/patil-mayur45) · mayurpatil4510@gmail.com

---

<div align="center">
Prioritising reliable scheduling, accurate coverage and clear conflict detection.
</div>
