# Presentation plan (10–12 minutes, 5 speakers)

Built against the course rubric (20 points). Each member speaks about 2 minutes, which covers **Team Coordination (2 pts)**. The live demo follows `docs/DEMO.md`; screenshots in `docs/screenshots/` can go on the slides as a backup if the demo fails.

| Time | Speaker | Slides / demo | Rubric criterion |
|---|---|---|---|
| 0:00–1:30 | **Badih** | Title + team. Problem: car buyers in Lebanon face haggling, hidden prices and unclear availability. Goal: one fixed USD price (with LBP), live stock, test drive to delivery online, Arabic and English. Scope in / out (no used cars, no workshop). | Project Clarity & Objectives (3) |
| 1:30–3:30 | **Ali** | Process: incremental, 4 sprints (show OpenProject Gantt + board). Phase I requirements (70 FR + 15 NFR) → Phase II design → Phase III tests → Phase IV build. GitHub: issues, milestones, branch per task, pull request reviewed by another member, CI on every PR. | Software Engineering Process (3) |
| 3:30–5:30 | **Mohammad Wajih** | Architecture diagram (React → Express REST → SQLite, one Node process). Technical decisions: SQLite over PostgreSQL, JWT + roles + audit log, simulated notifications, PDFs. Security: HTTPS, sessions, backups. | Technical Content (6) |
| 5:30–9:30 | **Mustafa + Mariam** | Live demo: customer side (catalogue, budget slider, Arabic, book test drive with QR) — Mustafa. Staff side (deal → deposit → contract → delivery, reports) — Mariam. | Technical Content (6) |
| 9:30–11:00 | **Ali** | Testing: 214 backend + 100 frontend automated tests, named by requirement ID; traceability matrix; load test (50 users, p95 < 3 s); green CI. Known limitations. | Technical Content (6) |
| 11:00–12:00 | **Badih** | Summary, what we learned, questions. | Delivery (3) |

## Slide tips (Visual Presentation Quality, 3 pts)

- 10–12 slides. One idea per slide, max ~5 short bullets; let the screenshots and the architecture diagram carry the content.
- Same template and fonts on every slide; use the app's dark blue / black look so slides match the demo.
- Put the GitHub link and a QR code to it on the last slide.

## Delivery tips (Delivery & Communication, 3 pts)

- Rehearse twice with a timer; the demo is the part that overruns.
- Log in to every demo account in separate browser profiles beforehand; reset the data with `npm run seed -- --reset` the morning of.
- Hand over clearly: "Now Mariam will show the staff side."
