# Plan: building the Accountable MVP

How to build what `docs/intent.md` asks for and `docs/spec.md` specifies. Requirement numbers (R1, R10...) and concern numbers refer to `docs/spec.md`. Test IDs (B1, F1, E1...) refer to [Proof](#proof).

Nothing exists yet apart from docs, so every file below is new except the ones marked *(edit)*.

## Files that change

### Root

| File | What it holds |
|---|---|
| `package.json` | npm workspaces `["frontend"]`; scripts `dev`, `seed`, `test`, `test:backend`, `test:frontend`, `test:e2e`; dev dependencies `concurrently`, `@playwright/test` |
| `package-lock.json` | lock file |
| `pyproject.toml`, `uv.lock` | Python 3.12 project: FastAPI, Uvicorn, SQLAlchemy, Pydantic, Faker (pinned); dev: pytest, httpx. pytest config: `pythonpath = ["backend"]`, `testpaths = ["backend/tests"]` |
| `playwright.config.ts` | installed Chrome (`channel: "chrome"`), global setup and teardown, one worker (shared test database) |
| `scripts/check_prerequisites.mjs` | run before `dev`, `seed` and `test`: checks Node 24+ and that `uv` is on PATH, prints a plain fix if not (concern 11) |
| `.gitignore` *(edit)* | add `data/` and `e2e/.tmp/` |
| `docs/spec.md` *(edit)* | Phase 0 only: record the chosen mockup and update Look and feel to match |
| `docs/STATUS.md` *(edit)* | prerequisites, install and run steps, progress after each phase, manual check results |

Scripts (no shell-specific syntax, so they work in cmd, PowerShell and bash):

- `dev`: `concurrently --kill-others --names api,web "uv run uvicorn app.main:app --app-dir backend --port 8000" "npm run dev -w frontend"`. `uv run` syncs the environment first, so no separate `uv sync` step.
- `seed`: `uv run python -m app.seed` with `backend` on the path; `npm run seed -- --large` passes `--large` through.
- `test`: `npm run test:backend && npm run test:frontend && npm run test:e2e`.

### Backend (`backend/`)

| File | What it holds |
|---|---|
| `app/__init__.py` | |
| `app/config.py` | database path from `ACCOUNTABLE_DB_PATH` (default `data/accountable.db`) |
| `app/clock.py` | `today()` and `now()` (local time). Everything that compares with today calls these, so tests can fix the date |
| `app/db.py` | engine (foreign keys on, WAL, `busy_timeout`), metadata, the four tables and their indexes and check constraint, `init_db()` |
| `app/domain.py` | stage list and order, usual probabilities, `is_late()`, `expected_revenue_cents()`, open/closed helpers |
| `app/schemas.py` | Pydantic models for create, update, list responses, detail responses, delete impact, timeline, pipeline, dashboard |
| `app/main.py` | FastAPI app; on start, creates the database and seeds it if the file didn't exist (R2); mounts routers; `GET /api/health` |
| `app/routers/organizations.py` | organization CRUD, delete impact, `GET /api/industries` |
| `app/routers/contacts.py` | contact CRUD, status filter with counts, delete impact, timeline |
| `app/routers/deals.py` | deal CRUD, stage and open filters, delete impact, timeline |
| `app/routers/activities.py` | create, edit, delete; refuses `stage_change` |
| `app/routers/pipeline.py` | `GET /api/pipeline`, `POST /api/pipeline/move` |
| `app/routers/dashboard.py` | `GET /api/dashboard` |
| `app/services/list_query.py` | shared search (escaped `LIKE`, case-insensitive), sort with `id` as tie-break, pagination, total count |
| `app/services/deal_service.py` | `change_stage()`: R10, R11, R12, in one transaction. Called by deal PATCH and pipeline move, nowhere else |
| `app/services/position_service.py` | position for a drop between `before_id` and `after_id`; renumbers a column when the gap is under 1e-6 |
| `app/services/delete_service.py` | delete impact counts and deletes for each record kind, one transaction each (R15, R16) |
| `app/services/timeline_service.py` | deal timeline; contact timeline = own activities + activities of deals where they are the current main contact (concern 8) |
| `app/services/dashboard_service.py` | one function per figure: headline figures, revenue and deals won per month, deals lost per month, funnel, follow-up groups, recent activity |
| `app/seed/__init__.py` | |
| `app/seed/__main__.py` | command line: deletes all rows (doesn't delete the file, so it works while the app runs, R3) and loads sample data, or the large set with `--large` |
| `app/seed/sample_data.py` | R70 generator: fixed random seed, Faker seeded, dates relative to `clock.today()`, stage-change history that matches each deal |
| `app/seed/large_data.py` | R71 generator: 500 organizations, 5,000 each of contacts, deals, activities, bulk inserts |
| `tests/conftest.py` | temp database per test, refuses to run if the path resolves to `data/accountable.db`; fixed-date clock; `TestClient`; small fixture builders |
| `tests/fixtures/dashboard_fixture.py` | hand-built data with known dashboard answers |
| `tests/test_*.py` | listed under [Proof](#proof) |

### Frontend (`frontend/`)

| File | What it holds |
|---|---|
| `package.json` | React, React Router, TanStack Query and Table, Recharts, dnd-kit, React Hook Form, Zod, Radix UI, Lucide, date-fns, Sonner, the three `@fontsource` packages; dev: Vite, TypeScript, Vitest, Testing Library, jsdom |
| `index.html`, `tsconfig.json`, `vite.config.ts` | Vite config with `/api` proxy to `API_TARGET` (default `http://localhost:8000`) and Vitest settings (jsdom, setup file) |
| `src/main.tsx`, `src/App.tsx` | entry, QueryClient, router, routes |
| `src/test/setup.ts` | Testing Library matchers, `ResizeObserver` stub for Recharts |
| `src/theme/tokens.css`, `src/theme/global.css`, `src/theme/fonts.ts` | color, radius, shadow, type tokens from spec Look and feel; bundled fonts (concern 3) |
| `src/api/client.ts` | fetch wrapper; turns a 422 into field errors for forms |
| `src/api/types.ts`, `src/api/queryKeys.ts` | response types, query keys |
| `src/api/organizations.ts`, `contacts.ts`, `deals.ts`, `activities.ts`, `pipeline.ts`, `dashboard.ts` | typed calls and TanStack Query hooks |
| `src/lib/format.ts` | money (`$12,500`, `$40k`, `$1.2M`), percentages, dates |
| `src/lib/deals.ts` | stage metadata (label, color, badge text color), `isLate()`, `expectedRevenueCents()` |
| `src/lib/pipeline.ts` | column and board totals, neighbours for a drop, apply a move to the board (for optimistic update and rollback) |
| `src/lib/deleteMessages.ts` | confirm dialog wording with counts (R15) |
| `src/lib/useTableUrlState.ts` | search, sort, order, filter, page and page size in the URL (R25) |
| `src/forms/schemas.ts` | Zod schemas for organization, contact, deal, activity |
| `src/components/AppLayout.tsx`, `Sidebar.tsx` | shell and navigation (per chosen mockup) |
| `src/components/DataTable.tsx`, `SearchBox.tsx`, `Pagination.tsx`, `RowMenu.tsx`, `EmptyState.tsx`, `FilterTabs.tsx` | server-driven table parts; search waits 250 ms (R22) |
| `src/components/Drawer.tsx`, `ConfirmDialog.tsx` | Radix-based drawer and dialog |
| `src/components/Badges.tsx` | stage, status, Late badges |
| `src/components/OrganizationForm.tsx`, `ContactForm.tsx`, `DealForm.tsx`, `ActivityForm.tsx` | drawer forms |
| `src/components/Timeline.tsx`, `FollowUpList.tsx` | timeline and follow-up list with Mark done |
| `src/components/WonCloseDatePrompt.tsx` | concern 6: "Close date is 15 Jan 2027. Set it to today?" |
| `src/components/pipeline/Board.tsx`, `Column.tsx`, `DealCard.tsx` | dnd-kit board |
| `src/components/dashboard/StatCard.tsx`, `RevenueLineChart.tsx`, `WonLostBarChart.tsx`, `PipelineFunnel.tsx`, `RecentActivity.tsx` | dashboard parts |
| `src/pages/Dashboard.tsx`, `Pipeline.tsx`, `Deals.tsx`, `DealDetail.tsx`, `Contacts.tsx`, `ContactDetail.tsx`, `Organizations.tsx`, `OrganizationDetail.tsx`, `NotFound.tsx` | pages |
| `src/**/*.test.ts(x)` | listed under [Proof](#proof) |

### End-to-end (`e2e/`)

| File | What it holds |
|---|---|
| `global-setup.ts`, `global-teardown.ts` | start and stop the backend (port 8100) and frontend (port 5180) on `e2e/.tmp/test.db`, so a running dev app doesn't clash |
| `helpers/app.ts` | `reseed()` (runs the seed command against the test database), `restartBackend()`, `api` helpers to check results through the API |
| `helpers/pipeline.ts` | drag helpers: pointer drag with explicit mouse steps, and keyboard moves |
| `fixtures.ts` | extends `test`: fails the test on any console error (R8), reseeds once per file |
| `*.spec.ts` | listed under [Proof](#proof) |

The backend for end-to-end tests is started by the global setup, not Playwright's `webServer`, so `restartBackend()` can stop and start it. It runs the virtual environment's Python directly (`.venv/Scripts/python.exe` on Windows, `.venv/bin/python` elsewhere) so stopping it stops the real server process.

## Order of work

Eight phases. Each ends with something that runs, and its listed tests pass before the next phase starts. Update `docs/STATUS.md` at the end of each phase. Tests are written in the same phase as the code they prove, not saved for the end.

### Phase 0: Decisions (owner)

1. Accept or answer concerns 1-13 in the spec.
2. Record the chosen mockup. The "Design: chosen mockup" commit doesn't say which of A, B or C was chosen, and the spec's Look and feel still describes the original design. The owner names the mockup (or mix) and the reasons; the agent updates Look and feel to match.

Phases 1 and 2 don't depend on the look and can start straight away. Phase 3 can't start until step 2 is done.

### Phase 1: Skeleton

1. Root `package.json`, `pyproject.toml`, `uv.lock`, `scripts/check_prerequisites.mjs`.
2. `backend/app/config.py`, `clock.py`, `db.py` (all four tables), `main.py` with `/api/health` and create-on-start.
3. Vite + React app in `frontend/` that calls `/api/health` through the proxy and shows "API connected".
4. Test runners: pytest with `conftest.py` and its real-database guard, Vitest with setup file, Playwright with global setup and console fixture. One trivial test of each kind.
5. `docs/STATUS.md`: prerequisites (Node 24+, uv), `npm install`, `npm run dev`, URL to open.

Exit: on Windows first, then Mac or Linux, a fresh clone runs with `npm install` then `npm run dev`; Ctrl+C stops both processes; `npm test` passes. Tests: B1, B2, B3, F0, E0.

### Phase 2: Data and API

Work in this order, because each step uses the one before.

1. **Domain and seed.** `domain.py`, `sample_data.py`, `large_data.py`, `seed/__main__.py`. First start seeds automatically. Tests: B4-B7.
2. **Lists and CRUD.** `list_query.py`, the organization, contact, deal and activity routers with validation. Tests: B10-B21.
3. **Deleting.** `delete_service.py`, delete-impact endpoints. Tests: B30-B35.
4. **Stage changes, pipeline and timelines.** `deal_service.py`, `position_service.py`, `timeline_service.py`, pipeline router. Every path that changes a stage goes through `change_stage()`. Tests: B40-B53.
5. **Dashboard.** `dashboard_service.py` and its router, tested against `dashboard_fixture.py` with a fixed date. Tests: B60-B66.
6. **Performance.** Large dataset in a session-scoped temp database; time each list, search, sort, the pipeline and the dashboard. Add or change indexes if any call misses 300 ms. Tests: B70.

Exit: every endpoint in the spec's API table works against the sample data; all backend tests pass. No UI beyond the skeleton.

### Phase 3: App shell and tables

1. Tokens, fonts, `AppLayout`, `Sidebar`, routes for all pages (placeholders for those not built yet).
2. `format.ts`, `deals.ts`, `useTableUrlState.ts`, `deleteMessages.ts`, `forms/schemas.ts`, with their unit tests.
3. Shared parts: `DataTable`, `SearchBox`, `Pagination`, `RowMenu`, `EmptyState`, `FilterTabs`, `Drawer`, `ConfirmDialog`, `Badges`.
4. Organizations table, then Contacts (status filter with counts), then Deals (stage filter, Late badge), each with add and edit in the drawer and delete with the confirm dialog.

Exit: all three tables work against the real API; changes survive a refresh and a backend restart. Tests: F1-F8, E1-E8.

### Phase 4: Record pages, activities and timelines

1. Organization, contact and deal pages (R30-R32), including the deal page's stage stepper (uses the same PATCH, so R10-R12 apply).
2. `ActivityForm`, `Timeline`, `FollowUpList` (timeline use), Mark done.
3. A deal whose organization was deleted can be opened and edited, and the form makes the user pick an organization before saving (R15).
4. `WonCloseDatePrompt` on the deal page (concern 6).

Exit: every record links to the records related to it; an activity logged on a deal shows on the deal and its main contact. Tests: F9-F11, E9, E14-E18, E22.

### Phase 5: Pipeline

1. `lib/pipeline.ts` with unit tests first: totals, drop neighbours, applying and undoing a move.
2. `Board`, `Column`, `DealCard`: six columns, header totals, Late badges, Won and Lost limited to 90 days with Show all.
3. dnd-kit sortable across columns, pointer and keyboard sensors. On drop: apply the move to the cached board at once, call `POST /api/pipeline/move`, replace the card with the server's copy, roll back with a toast on failure, then refresh the deals and dashboard queries.
4. "+ Add deal" per column (opens `DealForm` with that stage; new card at the top). `WonCloseDatePrompt` on a card moved to Won.

Exit: moves survive a refresh; totals change the moment a card drops; the deal page and deals table show the new stage and probability. Tests: F12-F15, E10-E13, E20, E23.

### Phase 6: Dashboard

1. Stat cards, line chart, bar chart, funnel, follow-ups, recent activity, laid out per the chosen mockup. Data from `GET /api/dashboard`, refetched each time the page opens (R63).
2. As soon as it renders with sample data, show it to the owner (concern 13) and adjust before moving on.

Exit: the owner is happy with the direction; figures match the data. Tests: F16-F17, E1 (full version), E12, E17, E21.

### Phase 7: Hardening and sign-off

1. Full `npm test` green on Windows and on Mac or Linux.
2. Load the large dataset (`npm run seed -- --large`) and check tables, search and the pipeline in the browser (R7, criterion 9).
3. Polish pass: keyboard focus, empty states, error messages, console clean, brand rules (no one-edge borders, at most one subtle gradient).
4. Manual walkthrough in Chrome, Edge, Firefox and Safari (or WebKit, see Risks), results in `docs/STATUS.md`.
5. Owner walkthrough and sign-off.

Exit: the owner signs off.

## Risks

| Risk | Where it bites | What we do |
|---|---|---|
| Mockup choice isn't recorded in the spec | Phase 3 builds the wrong look | Phase 0 step 2 blocks Phase 3 |
| `npm run dev` misbehaves on Windows (`uv` missing, one process left running after Ctrl+C) | Criterion 1 fails for the owner | Phase 1 is checked on Windows first; `concurrently --kill-others`; prerequisite check script with a plain message |
| Stopping the backend in end-to-end tests leaves Python running on Windows (killing `uv` doesn't kill its child) | Restart tests hang or hit the old server | Global setup runs the venv's Python directly; `restartBackend()` waits for the port to close and for `/api/health` on the new process |
| Drag and drop is flaky in tests, especially exact drop spots in another column | Pipeline tests fail at random or get skipped | Pointer drags move in small steps and wait for dnd-kit's drop indicator; keyboard moves as a second path; results checked through the API as well as the screen |
| Card order corrupted (equal positions, tiny gaps) | Cards jump after refresh | Float positions, renumber the column in the same transaction under 1e-6; tests with 60 drops into the same spot |
| Optimistic board and server disagree | Totals show one thing, refresh shows another | Client replaces the card with the server's copy; rollback on error; deals and dashboard queries refreshed after each move |
| A stage change path skips the rules (e.g. deal form PATCH vs pipeline move) | Probability or contact status wrong, missing timeline entry | One function, `change_stage()`, used by both; tests call both endpoints |
| Tests depend on today's date (late deals, follow-up groups, months) | Tests fail around midnight or month end | `clock.py` with a fixed date in backend tests; frontend helpers take "today" as an argument; seed uses the same clock |
| Dashboard month boundaries or time zones off by one | Criterion 6 fails | Dates stored as plain `YYYY-MM-DD`; "today" is the computer's local date (browser and server are the same machine); fixture tests include deals on the first and last day of a month |
| Sorting by computed columns (contact count, open pipeline) or joined names is slow | Criterion 9 fails | Aggregates as grouped subqueries joined once; indexes from the spec; B70 catches it in Phase 2 |
| Search text containing `%` or `_` matches everything | Wrong search results | `list_query.py` escapes `LIKE` wildcards; tested |
| Pages shift when many rows share a sort value | Records appear twice or never across pages | Every sort adds `id` as a tie-break |
| `npm run seed` while the app is running | "database is locked" | Seed deletes rows in one transaction rather than deleting the file; WAL and `busy_timeout` |
| Tests touch the owner's data | Data lost | `ACCOUNTABLE_DB_PATH` for tests; pytest and Playwright setup refuse to start if it resolves to `data/accountable.db` |
| Faker output changes between versions | Sample data differs after an upgrade; B6 fails | Faker pinned in `uv.lock`; B6 compares two runs, not a stored snapshot |
| Recharts doesn't render in jsdom | Dashboard unit tests fail for the wrong reason | `ResizeObserver` stub; chart contents checked in end-to-end tests, unit tests cover the data passed to charts |
| "Visually stunning" is subjective | Rework at sign-off | Owner sees the real dashboard in Phase 6 |
| No Mac for Safari | Criterion 10 partly unproven | Playwright WebKit as a stand-in, said plainly at sign-off; owner decides |
| Marigold and Coral look alike; brand colors faint on white | Charts hard to read | Stage names always next to their color; darker text shades from the spec |

Decided against, so nobody reintroduces them: copying deal activities onto the contact when saved (breaks when the main contact changes); integer positions renumbered on every move (many writes per drop); a test-only reset endpoint in the API (the seed command does the job and also proves R3); computing dashboard figures in the browser (the server owns them).

## Proof

`npm test` runs all three groups against their own database. Each test names the requirement or criterion it proves in its name or docstring.

### Backend unit tests (pytest, `backend/tests/`)

**test_setup.py**
- B1. `/api/health` returns ok (R1).
- B2. A missing database file is created, with all four tables, on start (R2).
- B3. The test setup refuses to run when the path resolves to `data/accountable.db` (Risks).

**test_seed.py**
- B4. First start on a new file seeds sample data; start on an existing file doesn't reseed (R2).
- B5. Running the seed command empties and reloads, including while a connection is open (R3).
- B6. Two seed runs on the same date give identical data (R70).
- B7. The sample data has every status and stage, about 15 contacts with no organization, 6-8 late deals, Won and Lost across 12 months, about 10 overdue, 3 due today and 10 upcoming follow-ups, and a stage-change history matching each deal's stage (R70).

**test_records.py**
- B10. Valid create for each record kind saves it; missing required fields give 422 with field messages (Records).
- B11. A deal can't be created or edited without an organization (Records, R15).
- B12. Contact email checked only if given; deal value under 0 and probability outside 0-100 are refused (Records).
- B13. An activity must link to exactly one of contact or deal.
- B14. `stage_change` activities can't be created, edited or deleted through the API (concern 7).
- B15. A change survives disposing the engine and reopening the file (R4).

**test_lists.py**
- B16. Search matches each listed field for each table, ignoring case, across all pages (R22).
- B17. `%` and `_` in search are matched literally (Risks).
- B18. Every sortable column sorts both ways, including computed and joined columns (R21).
- B19. Pagination returns the right slice and total; no row repeats or goes missing across pages with equal sort values (R21).
- B20. Contact status filter returns the right rows and counts (R23).
- B21. Deal stage and open filters return the right rows (R24).

**test_delete.py**
- B30. Deleting an organization keeps its contacts and deals with a blank organization (R15).
- B31. Deleting a contact keeps their deals with a blank main contact and deletes the contact's activities (R15).
- B32. Deleting a deal deletes its activities, including stage changes (R15).
- B33. Delete impact counts are right for each kind (R15).
- B34. A failure partway through a delete leaves nothing changed (R16).
- B35. A deal with a blank organization can be read; saving it still needs an organization (R15).

**test_stage_rules.py**
- B40. A stage change sets the usual probability, for every stage, through deal PATCH and through pipeline move (R10).
- B41. A stage change logs "Moved from {old} to {new}" on the deal, dated now (R10).
- B42. A hand-set probability survives other edits and is replaced on the next stage change (R11).
- B43. A PATCH that repeats the current stage changes nothing and logs nothing (R11).
- B44. Moving to Won makes a lead or qualified main contact a customer; no main contact is fine; moving out of Won leaves the contact a customer (R12, concern 9).
- B45. Moving to Won doesn't change the close date (intent, concern 6).

**test_calculations.py**
- B46. Late only when open and close date before today; Won and Lost never late (R13).
- B47. Expected revenue per deal; open totals exclude Won and Lost (R14).

**test_timelines.py**
- B48. A deal's timeline is newest first and includes stage changes (R33).
- B49. A contact's timeline has their own activities and those of deals where they're the current main contact, newest first, each deal entry carrying the deal's name and id (R33, R41).
- B50. Changing a deal's main contact moves its activities to the new contact's timeline (concern 8).

**test_pipeline.py**
- B51. A drop between two cards gets a position between them; at the top, before the first; at the bottom, after the last; into an empty column, works (R52).
- B52. 60 drops into the same spot trigger renumbering and keep the order (R52).
- B53. `GET /api/pipeline` groups by stage in position order; Won and Lost limited to 90 days unless `closed_days=all` (R50).

**test_dashboard.py** (fixed date, `dashboard_fixture.py`)
- B60. Open value and expected revenue (R61, R14).
- B61. Revenue and deals won this month and last month, and the change (R61).
- B62. Revenue won per month and deals won and lost per month for 12 months, including deals on the first and last day of a month (R61, criterion 6).
- B63. A won deal counts in its close-date month, even if that month is in the future (R62).
- B64. Funnel count, value and expected revenue per open stage, plus Won in the last 90 days (R61).
- B65. Follow-ups grouped into overdue, due today, upcoming (7 days); done and later ones left out (R42, concern 10).
- B66. Recent activity is the latest 10, stage changes included (R61).

**test_performance.py**
- B70. With the large dataset: each table's list, search and sort, the pipeline, a pipeline move and the dashboard each respond in under 300 ms (R7, criterion 9).

### Frontend unit tests (Vitest, next to the code in `frontend/src/`)

- F0. App renders "API connected" with a mocked health call (Phase 1 smoke).
- F1. `format.test.ts`: `$12,500`, `$0`, `$40k`, `$1.2M`, dates (Tone).
- F2. `deals.test.ts`: late check with a given today; expected revenue; every stage has a label and colors (R13, R14).
- F3. `useTableUrlState.test.tsx`: search, sort, filter, page read from and written to the URL; back restores the previous state (R25).
- F4. `schemas.test.ts`: deal needs name, organization, value 0 or more, probability 0-100; contact email checked only if given; activity needs type and description (R26).
- F5. `deleteMessages.test.ts`: wording and counts for each kind, singular and plural (R15).
- F6. `DataTable.test.tsx`: clicking a heading toggles sort; row menu has Edit and Delete; clicking a row navigates (R20).
- F7. `SearchBox.test.tsx`: waits 250 ms after typing before searching (R22).
- F8. `EmptyState.test.tsx`: "No contacts match 'zz'. Clear search" and clearing works (R27).
- F9. `Timeline.test.tsx`: newest first; no Edit or Delete on stage changes; "On deal" link on contact timelines; Mark done shown for follow-ups (R33).
- F10. `DealForm.test.tsx`: a deal with a blank organization can't be saved until one is chosen; main contact picker lists the organization's contacts first (R15, Records).
- F11. `WonCloseDatePrompt.test.tsx`: shows only for a future close date; Keep changes nothing; Set to today sends today (concern 6).
- F12. `pipeline.test.ts`: column and board totals before and after a move; Won and Lost excluded from board totals (R53, R14).
- F13. `pipeline.test.ts`: drop neighbours at top, middle, bottom and in an empty column (R52).
- F14. `pipeline.test.ts`: applying a move then undoing it restores the board exactly (R53).
- F15. `Board.test.tsx`: on a failed save the card goes back and a toast shows (R53).
- F16. `FollowUpList.test.tsx`: groups overdue, today, upcoming; Mark done removes the item at once (R42).
- F17. `Dashboard.test.tsx`: maps the dashboard response to stat cards and chart data; empty data shows empty states, not errors (R61).

### End-to-end tests (Playwright, installed Chrome, `e2e/`)

Every test uses `fixtures.ts`, so any console error fails it (R8, criterion 8). The test database is reseeded at the start of each file.

- E0. `smoke.spec.ts`: the app opens and shows the page with no console errors (Phase 1).
- E1. `dashboard.spec.ts`: `/` shows stat cards, line chart, bar chart, funnel, follow-ups and recent activity, all with data (criterion 1, R60, R61).
- E2. `organizations.spec.ts`: add, find by search, sort, edit; after reload and after `restartBackend()` the changes are there (criterion 2, R4).
- E3. `contacts.spec.ts`: as E2, plus a lead with no organization and the status filter with counts (criteria 2, 3).
- E4. `deals.spec.ts`: as E2, plus a late deal shows the Late badge in the table and on its page (criteria 2, 4, R13).
- E5. `pagination.spec.ts`: page 2 works; searching finds a record only on a later page; page size change; URL state survives reload and back (R21, R25).
- E6. `delete-organization.spec.ts`: dialog shows the counts; afterwards its contacts and deals exist with no organization (criterion 2, R15).
- E7. `delete-contact.spec.ts`: their deals remain with no main contact; their activities are gone (R15).
- E8. `delete-deal.spec.ts`: its activities are gone (R15).
- E9. `record-pages.spec.ts`: organization page shows contacts, deals and summary figures; contact page shows organization and deals; deal page shows organization and main contact; stage stepper changes the stage (criterion 3, R30-R32).
- E10. `pipeline-drag.spec.ts`: drag to another column; stage and probability change on the card, deal page and deals table; stage-change entry on the deal timeline and in recent activity; column and board totals change at once (criteria 4, 5).
- E11. `pipeline-order.spec.ts`: a card dropped in the middle of its own column, and in the middle of another column, stays there after reload (criterion 4).
- E12. `pipeline-won.spec.ts`: moving to Won makes the main contact a customer; the dashboard's won figures and charts include the deal (criteria 4, 6).
- E13. `pipeline-add.spec.ts`: "+ Add deal" in a column creates a deal at that stage and probability, at the top of the column (criterion 4, R54).
- E14. `probability.spec.ts`: a hand-set probability survives reload and resets on a stage change (R11).
- E15. `activity-deal.spec.ts`: a call with a follow-up date on a deal appears on the deal's and main contact's timelines, newest first, and on the dashboard as due or upcoming (criterion 5).
- E16. `activity-contact.spec.ts`: an activity on a contact appears only on that contact (criterion 5).
- E17. `follow-up-done.spec.ts`: Mark done on the dashboard removes it there and shows it done on the timeline (criterion 5, R42).
- E18. `activity-edit.spec.ts`: edit and delete work; a stage-change entry offers neither (concern 7).
- E19. `reset.spec.ts`: after changes, the seed command brings back the sample data (criterion 2, R3).
- E20. `pipeline-keyboard.spec.ts`: a card moved to another column with the keyboard changes stage (R55).
- E21. `dashboard-refresh.spec.ts`: after marking a deal Won and adding a follow-up elsewhere, opening the dashboard shows both (R63, criterion 6).
- E22. `deal-orphan.spec.ts`: after its organization is deleted, editing a deal requires choosing an organization (R15).
- E23. `pipeline-closed.spec.ts`: Won and Lost show the last 90 days; Show all shows older deals (R50).

### Manual checks before sign-off

Recorded in `docs/STATUS.md`:

- Fresh clone on Windows and on Mac or Linux, following only `docs/STATUS.md` (criterion 1).
- Every section and action in Chrome, Edge, Firefox and Safari (or WebKit), each screen checked by eye, console open (criteria 8, 10).
- Large dataset loaded: tables, search and the pipeline feel instant (criterion 9).
- Owner walkthrough and sign-off, including whether the dashboard is visually stunning (criteria 7, 8).
