# Full Stack Motors — Car Dealership System

[![CI](https://github.com/MohammadWSaleh/Car-Dealership/actions/workflows/ci.yml/badge.svg)](https://github.com/MohammadWSaleh/Car-Dealership/actions/workflows/ci.yml)

*Full Specs. Full Style. Full Stack.* — CSC490 Software Engineering project (Phase IV: implementation), instructor Dr. Ramzi A. Haraty.

**Repository:** https://github.com/MohammadWSaleh/Car-Dealership

## Team

| Member | Student ID | Main responsibility |
|---|---|---|
| Mohammad Wajih Mohammad Saleh | 202302931 | Platform and sales flow: accounts, deals, payments, admin, security, backups |
| Badih El Halabi | 202103517 | Catalogue and customer web: catalogue, comparison, calculators, public site, Arabic/RTL |
| Mustafa Kassem Hammoud | 202308271 | Test drives, chat assistant, EV readiness check |
| Mariam Abadi | 202301173 | Inventory and delivery: stock, CSV import, waiting list, inspection, handover |
| Ali El Hajj | 202401030 | Owners Circle, notifications, reports, testing and load test |

Details and requirement IDs per member: [`docs/TEAM-PLAN.md`](docs/TEAM-PLAN.md).

## Screenshots

| Catalogue with monthly-budget slider | Car page |
|---|---|
| ![Catalogue](docs/screenshots/catalogue.png) | ![Car page](docs/screenshots/car-detail.png) |
| **Arabic (right-to-left)** | **Staff console (sales manager)** |
| ![Arabic home page](docs/screenshots/home-arabic.png) | ![Staff dashboard](docs/screenshots/staff-dashboard.png) |

A web platform for a new-car dealership in Lebanon: fixed non-negotiable USD prices (with LBP equivalent), live availability, test-drive booking, deposits and contracts, delivery workflow, Owners Circle loyalty programme. Arabic (right-to-left) and English. All **70 functional** and **15 non-functional** requirements of the Phase III SRS are implemented — see `docs/TRACEABILITY.md`.

## Architecture (deliberately simple)

One Node process serves both the API and the web app.

```
Browser ──HTTPS──> (Caddy, optional) ──> Node 22 + Express 5  ── SQLite file (WAL)
                                          ├─ /api/*  REST, JWT, role checks, audit log
                                          └─ /*      React single-page app (frontend/dist)
```

| Part | Technology |
|---|---|
| Backend | Node 22, Express 5, better-sqlite3, JWT, bcryptjs, PDFKit, helmet |
| Frontend | React 18, Vite, React Router, TanStack Query, i18next, Tailwind CSS, Recharts |
| Tests | Vitest + Supertest (backend, 214 tests), Vitest + Testing Library (frontend, 100 tests), Playwright (system suite) |

Backend modules (`backend/src/modules`): accounts, catalogue, saved, testdrives, assistant, ev, deals, payments, inventory, delivery, ownerscircle, reports, admin. Business rules shared by modules live in `services/core.js`.

## Run it

Requirements: **Node 22 or newer** and Git. Nothing else to install (the database is a file).

```bash
git clone https://github.com/MohammadWSaleh/Car-Dealership.git
cd REPO
```

```bash
cd frontend && npm install && npm run build      # builds the web app into frontend/dist
cd ../backend && npm install && npm start        # http://localhost:3000
```

The first start creates `backend/data/fsm.db` and fills it with demo data (20 car trims — the storefront shows the 7 BYD trims, other brands stay for trade-in and EV comparisons — stock, promotion, accessories, ten accounts and sales scenarios at every stage). Reset with `npm run seed -- --reset`.

Development with hot reload: run `npm run dev` in `backend` (port 3000) and `npm run dev` in `frontend` (port 5173, proxies `/api`).

### Demo accounts (password `Fsm@2026!`)

| Role | Email |
|---|---|
| Administrator | admin@fsm.lb |
| Sales Manager | manager@fsm.lb |
| Sales Consultants | consultant1@fsm.lb, consultant2@fsm.lb |
| General Manager | gm@fsm.lb |
| Accountant | accountant@fsm.lb |
| Delivery Coordinator | delivery@fsm.lb |
| Customers | customer@fsm.lb, customer2@fsm.lb, owner@fsm.lb (Owners Circle member, Arabic) |

### Tests and checks

```bash
cd backend  && npm test             # 214 tests; names start with the requirement ID, e.g. npm test -- -t "FR-PAY-04"
cd backend  && npm run loadtest     # NFR-PERF-01: 50 users, p95 under 3 s (starts its own server; or set `BASE_URL` to test a running one)
cd frontend && npm test             # formats, language switch, translated status badges
cd frontend && node scripts/check-i18n.mjs   # every text key exists in English and Arabic
```

Phase III's 85 test cases can be run against the demo data; `docs/DEMO.md` lists the screens for each role.

### Configuration (environment variables)

`PORT` (3000), `DB_PATH`, `UPLOAD_DIR`, `BACKUP_DIR`, `JWT_SECRET` and `DOC_KEY` (upload encryption key): with `NODE_ENV=production` the server **refuses to start** unless both are set to random values of at least 16 characters; otherwise it prints a warning and uses a built-in development secret, `PUBLIC_POST_LIMIT` (20 public form submissions per minute per IP), `STAFF_SESSION_MINUTES` (15), `CUSTOMER_SESSION_HOURS` (8), `TLS_KEY` + `TLS_CERT` (serve HTTPS directly), `SEED_ON_EMPTY=0` (no demo data). Business values (VAT, exchange rate, referral credit, hours, thresholds) are changed in the app under **Settings** (NFR-MNT-01).

### HTTPS (NFR-SEC-01)

Either set `TLS_KEY`/`TLS_CERT`, or put Caddy in front using `deploy/Caddyfile` (TLS 1.2 and 1.3 only). The server sends HSTS and other security headers.

### Backups (NFR-REL-01)

A backup runs every day (SQLite online backup, 14 kept) and on demand under **Backups**. Restore: `npm run restore -- <backup-name>`.

## Demo features (Phase IV extras)

| Feature | Where | What it does |
|---|---|---|
| F1 Budget-first finder | `/cars` | A monthly-payment slider re-sorts the cars live; loan term, down payment and interest are staff settings |
| F2 EV savings calculator | Electric / plug-in hybrid car page | Five-year cost chart against a petrol car, using staff-set fuel and electricity prices |
| F3 Price history and lock | Every car page | Public price chart and a "price locked 7 days with your quote" badge |
| F4 Trade-in estimate | `/trade-in`, staff **Trade-ins** | Instant value range from a formula with staff-set values; a consultant confirms an offer valid for a set number of days |
| F5 QR test-drive pass | Booking confirmation, staff **Test drives** | QR code with the booking code; staff check the customer in by scanning (where the browser supports it) or typing the code |
| F6 Smart order tracker | Customer order page | Steps with dates, estimated delivery date, delivery-day preparation and checklist, one notification per stage |
| F7 Saved cars and price-drop alerts | Heart on every car, **Account → Saved cars**, staff **Reports** | Customers save cars and get a message in their language when the fixed price drops; managers see the most saved cars |
| F8 Shareable comparison | `/compare?ids=…` | Copy a link to the same comparison, show differences only, best value marked per row, clean print |
| F9 Catalogue search | `/cars` | Search by brand, model, trim, or body/fuel words in English or Arabic; sort by range or newest; recently viewed cars |

## Where things are

```
backend/src/modules/   one file per SRS module (routes + rules)
backend/src/services/  auth, core business rules, PDFs, notifications, settings, backup
backend/tests/         214 tests named by requirement ID
frontend/src/pages/    public site and customer portal
frontend/src/staff/    staff console (role-based menu)
docs/                  traceability matrix, demo script, manual checks, team plan
```

## Design decisions and known limitations

- **SQLite instead of PostgreSQL.** One file, no database server to install, transactional and fast enough for one dealership; the SQL is plain and portable.
- **Simulated notifications.** E-mail and WhatsApp messages are written to a notification outbox (visible to the administrator) in English or Arabic according to the customer's language and opt-in; nothing is sent to real providers. Replace `services/notify.js` `send()` to connect SMTP or the WhatsApp API.
- **PDFs are in English.** The PDF library cannot shape Arabic text; screens and notifications are fully bilingual.
- **Stamp duty** is a setting (default 0.4% of the contract) pending confirmation with the accountant.
- **Plug-in hybrid running cost** assumes half of the driving is electric.
- A car is marked *Sold* when the contract is signed; a walk-in buyer gets an account automatically at handover.
- No real payment gateway: payments are recorded by staff (cash, transfer, cheque, card terminal) as in the SRS.

## Test levels
`npm test` (backend: unit + component), `npm run test:system` (the module tests over real HTTP against a live server), `npm test` in `frontend`, and `python3 system-tests/system_suite.py` (75 black-box browser/security/load/TLS/backup checks). Results and requirement coverage: `docs/TEST-REPORT.md`.

## Project management (GitHub + OpenProject)

- **Issues and milestones:** features, bugs and milestones (M1 Core system, M2 Demo features, M3 Testing and report, M4 Presentation) are GitHub Issues, created with `scripts/create-github-issues.sh`, and shown on a GitHub Projects board (New → In progress → In review → Tested → Done).
- **Branches and pull requests:** one branch per task (`feature/<module>-<short-name>`), merged into `main` through a pull request reviewed by another member. Commit messages start with the requirement ID.
- **OpenProject:** planning, task assignment per member and progress tracking. Exported reports are in [`docs/openproject/`](docs/openproject/).
- **Process:** incremental, four sprints — 1) database, accounts, catalogue; 2) deals, payments, test drives; 3) inventory, delivery, loyalty, reports; 4) tests, polish, presentation.


## Team and contributing

Work is tracked in GitHub Issues and the project board; every change goes through a pull request reviewed by another member (`CONTRIBUTING.md`). CI runs the backend and frontend tests on each pull request. Module ownership per member: `docs/TEAM-PLAN.md`. Repository setup commands: `docs/GITHUB-SETUP.md`.
