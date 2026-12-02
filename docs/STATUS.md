# Status

The MVP is built and every automated test passes. It is waiting on the manual checks and the owner's sign-off (see the end of this file).

## Running Accountable

You need, once:

- Node 24 or later: https://nodejs.org
- uv: https://docs.astral.sh/uv/getting-started/installation/

Then, from the project folder:

```
npm install
npm run dev
```

Open http://localhost:5173. The first start creates the database (`data/accountable.db`) and fills it with sample data.

Other commands:

- `npm run seed` resets the data to the sample data. It works whether or not the app is running.
- `npm run seed -- --large` loads a large dataset (500 organizations, 5,000 each of contacts, deals and activities) to check speed.
- `npm test` runs the backend, frontend and end-to-end tests. The end-to-end tests use Google Chrome and their own database, so your data is never touched.

## Progress

- 2026-11-30: `docs/intent.md` (now `docs/changes/mvp/intent.md`) clarified after an interview: delete rules, required links, stage probabilities, what happens on Won, activities on deal and contact timelines, data scale, browser support and sign-off.
- 2026-11-30: `docs/spec.md` written: requirements and design for the MVP, with open concerns listed at the top.
- 2026-11-30: three design mockups (A, B, C) of the dashboard and pipeline in `docs/mockups/`, as HTML with a screenshot beside each.
- 2026-11-30: `docs/spec.md` now has Order of work (phases 0-7), Risks and Proof (unit, end-to-end and manual checks).
- 2026-12-01: `docs/plan.md` (now `docs/changes/mvp/plan.md`) written: files that change, order of work in phases 0-7, risks, and proof (backend, frontend and end-to-end tests with IDs).
- 2026-12-01: Phase 0 done. The owner accepted every concern's proposal and chose mockup A; `docs/spec.md` records both.
- 2026-12-01: Phase 1 done. `npm run dev` starts backend and frontend; pytest, Vitest and Playwright (installed Chrome) run from `npm test`, the end-to-end tests on their own ports and database. Checked on Windows; not yet checked on Mac or Linux.
- 2026-12-01: Phase 2 done. Sample data (`npm run seed`) and the large dataset (`--large`); every API endpoint with search, sort, pagination, filters, delete rules, stage-change rules, card positions, timelines and dashboard figures. 81 backend tests pass, including every call under 300 ms on the large dataset (the board was 234 ms until response keys were made plain strings; now about 85 ms).
- 2026-12-01: Phase 3 done. Mockup A shell (sidebar, bundled fonts, brand tokens); Organizations, Contacts and Deals tables with server-side search, sort, pagination, status and stage filters, state in the URL, add and edit in a drawer, delete with a confirm dialog naming the counts. 24 frontend unit tests; end-to-end E2, E3, E5-E8 pass, plus the table half of E4. The end-to-end frontend uses its own Vite cache so it can run beside `npm run dev`.
- 2026-12-01: Phase 4 done. Organization, contact and deal pages with linked records, summary figures and a stage stepper; log, edit and delete activities with follow-up dates and Mark done; timelines with deal activities on the main contact and locked stage-change entries; the won-with-a-future-close-date prompt (concern 6). 31 frontend unit tests; end-to-end E4, E9, E14, E16, E18, E22 pass (E15 and E17 need the dashboard).
- 2026-12-01: Phase 5 done. Pipeline board with dnd-kit: drag between and within columns (cards stay where dropped), keyboard moves (left and right jump columns), optimistic totals with rollback and a message on failure, Add deal per column, Show all closed, a card search. A column draws 40 cards, then "Show 40 more": on the large dataset, drawing all ~3,700 draggable cards made the board load in 4.5 s and a drop take 2.9 s; now about 1 s and 0.3 s.
- 2026-12-01: Phase 6 done. Dashboard as mockup A: stat cards, revenue line chart, won and lost bar chart, pipeline bars, follow-ups with Mark done, recent activity. Brand colors fail some general chart contrast checks, so stage names, legends, tooltips and screen-reader tables carry the meaning too; Lost uses the grey `#8FA5AC`, which passes colorblind separation from Sea Green.
- 2026-12-01: Phase 7, automated part done. `npm test`: 81 backend, 41 frontend and 26 end-to-end tests pass, twice in a row. Two bugs found and fixed on the way: the sample data's stage history could be out of order, and an activity logged straight after a stage change sorted below it.
- 2026-12-01: `npm test` now runs all three suites even when one fails, prints a pass or fail summary, and exits non-zero if any test failed (checked with a deliberately failing backend and frontend test). Documented in `AGENTS.md` under Testing.
- 2026-12-02: Compared the app with mockup A again: the pipeline now has the mockup's 24px side margins, and "N more" and "Add deal" sit right under the cards. A test run failed because a second run started beside it and stopped its servers; the end-to-end setup now refuses to start while another run is active.
- 2026-12-02: Docs reorganized for future changes. `docs/spec.md` now describes the whole product as it stands (problem, decisions, requirements, design); the build phases, risks and test list stay in the MVP plan. Each change gets `docs/changes/<branch name>/` with its `intent.md` and `plan.md`; the MVP's are in `docs/changes/mvp/`. `AGENTS.md` says to read the spec first and only the current change's folder. New `docs/REVIEW.md` flags code the spec doesn't describe and checks changes against `docs/STANDARDS.md`, which `AGENTS.md` now points to.

## Differences from docs/changes/mvp/plan.md

- API hooks live in one file, `frontend/src/api/hooks.ts`, not one file per record.
- `npm run seed` runs `backend/seed.py`, which calls `backend/app/seed/cli.py`.
- Extra shared pieces: `RecordTablePage`, `RecordPage`, `Combobox`, `Pickers`, `Field`, `DeleteRecordDialog`, `pipeline/usePipelineMove.ts`, `lib/links.ts`, and `theme/pipeline.css` and `theme/dashboard.css`.
- The end-to-end frontend uses its own Vite cache and `--bypass-lock`, because Vite 8 refuses a second dev server for the same project.
- E14 changes the stage with the stage stepper rather than a drag (the drag rule is covered by E10).
- A deal's default sort in the Deals table is close date, newest first.

## Manual checks before sign-off

- [x] Microsoft Edge: every page opens with no console errors (automated walk, Windows).
- [x] Large dataset in Chrome: tables and search under 0.5 s after the page has loaded; pipeline drop saved in 0.3 s.
- [ ] Fresh clone on Mac or Linux, following only this file (only Windows checked so far).
- [ ] Firefox and Safari by hand: Playwright's Firefox and WebKit builds aren't installed here. On a Mac, Safari; otherwise `npx playwright install webkit` gives a stand-in.
- [ ] Owner walkthrough of every section and action, screens checked by eye, and the call on whether the dashboard is visually stunning.
