# Spec: the Accountable MVP

Requirements and design for the MVP described in `docs/intent.md`. Stack from `docs/TECH_STACK.md`, look from the `brand` skill.

## Concerns

Things to settle or watch before and during the build. Each one has a proposed answer, which the rest of this spec follows unless the owner says otherwise.

Decided 2026-12-01: the owner accepted every proposal below as written.

1. **Six stages, five brand colors.** The brand gives five colors in order (Sea Green, Marigold, Coral, Cerulean, Raspberry). Proposal: the four open stages take the first four in order, Won takes Midnight, Lost takes a neutral grey, and Raspberry is kept for alerts (late deals, overdue follow-ups) so it always means "needs attention". See [Stage colors](#stage-colors).
2. **Contrast.** Cerulean with white text is 3.96:1 and Raspberry with white text is 3.62:1, both below the 4.5:1 needed for small text. Sea Green and Marigold fail as text on white (the brand already says so). Proposal: use the brand colors as fills and chart marks; use darker shades (listed in [Colors](#colors)) for small text and for small badges with white text. Raspberry and Cerulean fills with white text are fine at 14px bold or larger.
3. **Fonts with no internet.** The brand fonts come from Google Fonts, but the app must work offline. Proposal: bundle them with `@fontsource` packages so they ship with the frontend.
4. **"Money always shown with its currency".** Proposal: show `$12,500` everywhere, since the MVP is US dollars only and `$` is the currency sign. Big dashboard figures add "USD" as a small label. If the owner wants "USD" on every figure, say so.
5. **Sample data ages.** Deals "running late" and follow-ups "due soon" only make sense relative to today. Proposal: the seed builds all dates relative to the day it runs. Data seeded months ago will look stale; `npm run seed` refreshes it.
6. **Won deal with a future close date.** The close date is not changed on Won, and the dashboard counts a won deal in its close-date month. A deal won today with a close date next month shows as next month's revenue. That follows the intent, but it may surprise. Proposal: when a deal moves to Won and its close date is in the future, show a small, non-blocking prompt on the card or deal page: "Close date is 15 Jan 2027. Set it to today?" with Set to today / Keep. Nothing changes unless the user clicks.
7. **Stage-change entries.** The intent says activities can be edited and deleted, and that stage changes appear in the timeline by themselves. Proposal: stage-change entries are stored as activities of a fourth, system type (`stage_change`) that can't be edited or deleted, so the history stays honest. They are deleted with their deal.
8. **Whose timeline a deal activity shows on.** Proposal: worked out when the timeline is read, not copied when the activity is saved. If a deal's main contact changes, the deal's activities move to the new contact's timeline. Stage-change entries also show on the main contact's timeline, since they are logged on the deal.
9. **Moving a deal out of Won.** Proposal: the contact stays a customer. Status only ever moves up automatically.
10. **"Upcoming" follow-ups.** Proposal: overdue means the follow-up date is before today; due today is today; upcoming is the next 7 days. Later follow-ups appear in the activity timeline but not on the dashboard list.
11. **One command to start.** A fresh checkout needs Node, uv and `npm install` first. Proposal: `npm run dev` runs `uv sync` and creates the database as part of starting, so after a one-time `npm install` it is genuinely one command. `docs/STATUS.md` lists the prerequisites (Node 24+, uv).
12. **Browser coverage.** The Playwright tests use installed Chrome (per the stack). Firefox, Safari and Edge are checked by hand in the final walkthrough. If the owner has no Mac, Safari can't be checked; Playwright's WebKit build is a reasonable stand-in but isn't the real Safari.
13. **"Visually stunning" is the owner's call.** It's success criterion 7 and 8. Show the dashboard to the owner early (with sample data) rather than at the end.

## Requirements

Numbered so tests and status updates can refer to them. "Must" items are needed for sign-off.

### General

- R1. `npm run dev` starts the backend and frontend together on Mac, Linux and Windows. The terminal prints the URL to open (`http://localhost:5173`). No internet connection is needed after install.
- R2. On first start, with no database file, the backend creates the database and fills it with sample data.
- R3. `npm run seed` deletes all data and reloads the sample data. It works whether or not the app is running.
- R4. Every change is saved to SQLite straight away and survives a refresh and a restart.
- R5. `npm test` runs frontend unit tests, backend unit tests and Playwright end-to-end tests, using a separate test database, and fails if any test fails.
- R6. Works in current Chrome, Edge, Firefox and Safari, at 1280px wide and up. Light mode only.
- R7. With 500 organizations and 5,000 each of contacts, deals and activities, every table page, search, sort and pipeline move responds in under 300 ms on a typical laptop.
- R8. No errors in the browser console during normal use.

### Records

Field rules. Required fields are marked *.

**Organization**: name*, website, industry, notes. Name max 200 chars. Website stored as entered; shown as a link (adds `https://` if missing). Industry is free text with suggestions from existing values.

**Contact**: first name*, last name, email, phone, job title, organization (optional), status* (`lead`, `qualified`, `customer`; default `lead`). Email checked for a valid format if given; not required to be unique.

**Deal**: name*, organization*, main contact (optional; any contact, but the picker lists contacts at the deal's organization first), stage* (default `New`), value* (US dollars, whole cents, 0 or more), probability* (0-100, whole number), close date* (expected, or actual once closed), position (order within its column, not shown).

**Activity**: type* (`note`, `call`, `email`, and system `stage_change`), linked to exactly one of contact or deal*, description*, occurred at* (date and time, default now), follow-up date (optional), done (default false; only meaningful with a follow-up date).

Stage probabilities: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.

### Business rules

- R10. When a deal's stage changes (from the pipeline, the deal form or anywhere else), its probability is set to the new stage's usual value, and a `stage_change` activity "Moved from {old} to {new}" is logged on the deal, dated now.
- R11. A probability edited by hand is kept until the stage next changes. Moving a card within its own column doesn't change the probability.
- R12. When a deal moves to Won and it has a main contact whose status isn't `customer`, that contact becomes `customer`.
- R13. A deal is **late** when its stage is not Won or Lost and its close date is before today. Late deals show a Raspberry "Late" badge in the deals table, on the pipeline card and on the deal page.
- R14. **Expected revenue** of a deal = value x probability / 100. Totals of value and expected revenue count open deals only (not Won or Lost).
- R15. Deleting asks first, in a dialog that names the record and says what happens to linked records, with counts:
  - Organization: "Delete Acme Ltd? Its 4 contacts and 2 deals will be kept, with no organization." Contacts and deals get a blank organization. A deal without an organization is allowed only in this case; editing such a deal requires choosing one before saving.
  - Contact: "Delete Jane Smith? The 3 deals where this is the main contact will be kept, with no main contact. The 7 activities logged on this contact will be deleted."
  - Deal: "Delete Acme renewal? Its 5 activities will be deleted."
- R16. Deleting runs in one database transaction.

### Tables (Organizations, Contacts, Deals)

- R20. Each table has a search box, sortable column headings (click toggles ascending, descending), an Add button, and Edit and Delete on each row (in a row menu). Clicking a row opens the record's page.
- R21. Search, sort and pagination run on the server, so they cover all records. 25 rows per page by default (choice of 25, 50, 100). The footer shows "1-25 of 1,240" and page controls.
- R22. Search matches, case-insensitive, anywhere in: organization name, website, industry; contact name, email, phone, job title, organization name; deal name, organization name, main contact name. Typing waits 250 ms before searching.
- R23. Contacts have a status filter: All, Lead, Qualified, Customer, with counts.
- R24. Deals have a stage filter (All, Open, each stage). Default is All.
- R25. Search text, sort, filter and page are kept in the URL, so refresh and the back button keep them.
- R26. Adding and editing happen in a side panel (drawer) over the table, so the table stays in view. Required fields and errors are shown inline.
- R27. An empty table, or a search with no results, says so plainly with a way forward ("No contacts match 'zz'. Clear search").

Columns:

| Table | Columns |
|---|---|
| Organizations | Name, Industry, Website, Contacts (count), Open deals (count), Open pipeline ($) |
| Contacts | Name, Organization, Job title, Email, Phone, Status |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Expected revenue, Close date |

### Record pages

- R30. **Organization page**: details (with Edit, Delete), its contacts (table), its deals (table with stage, value, close date, late badge), and summary figures: open pipeline value, expected revenue, revenue won to date.
- R31. **Contact page**: details and status, link to their organization, deals where they're the main contact, and their timeline. "Log activity" button.
- R32. **Deal page**: details (stage, value, probability, expected revenue, close date, organization, main contact), a stage stepper that changes the stage on click, and the deal's timeline. "Log activity" button.
- R33. **Timeline**: newest first by occurred at. Shows type icon, description, date, and for follow-ups the follow-up date with a "Mark done" checkbox. On a contact's timeline, entries logged on a deal show "On deal: {deal name}" as a link. Notes, calls and emails have Edit and Delete; stage changes don't.

### Activities and follow-ups

- R40. An activity can be logged from a contact page or deal page, in a drawer: type, description, occurred at, optional follow-up date.
- R41. A deal's activity shows on the deal's timeline and the current main contact's timeline. A contact's activity shows only on that contact.
- R42. A follow-up that isn't done shows on the dashboard as overdue, due today or upcoming (next 7 days). Marking it done (on the dashboard or a timeline) removes it from the dashboard straight away.

### Pipeline

- R50. One column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost. Won and Lost columns show deals closed in the last 90 days by default, with a "Show all" toggle, so the board stays quick.
- R51. Each card shows deal name, organization, value, probability, close date, and a Late badge when late.
- R52. Dragging a card to another column changes its stage (with R10-R12). Dragging within a column or to a spot in another column puts it exactly where it was dropped. The order survives a refresh.
- R53. The page header shows the total value and expected revenue of open deals. Each column header shows its count, total value and expected revenue. All figures update the moment a card is dropped (optimistic update; rolled back with a message if the save fails).
- R54. Each column has a "+ Add deal" button that opens the deal drawer with that stage set. The new card goes to the top of the column.
- R55. Cards can also be moved with the keyboard (library-provided).
- R56. Clicking a card opens the deal page.

### Dashboard

- R60. The landing page (`/`).
- R61. Shows, for figures computed on the server from the live data:
  - Headline figures: open pipeline value, expected revenue, revenue won this month (with change vs last month), deals won this month.
  - **Line chart**: revenue won per month, last 12 months.
  - **Bar chart**: deals won per month, last 12 months (bars), with deals lost alongside in a muted color.
  - **Pipeline funnel**: one bar per open stage (New to Negotiation) plus Won in the last 90 days, width by value, labeled with deal count, value and expected revenue.
  - **Follow-ups**: overdue (Raspberry), due today, upcoming; each with contact or deal link and a Mark done checkbox.
  - **Recent activity**: latest 10 activities of all types, including stage changes, with links.
- R62. A won deal counts in the month of its close date.
- R63. The dashboard re-fetches when opened, so a deal just marked Won or a follow-up just added is reflected.

### Sample data

- R70. Generated by a seeded random generator (same data each reset, dates relative to today):
  - 40 organizations across at least 8 industries (software, manufacturing, healthcare, retail, logistics, finance, education, hospitality).
  - 150 contacts: about 50% leads, 25% qualified, 25% customers; about 15 with no organization.
  - 120 deals at every stage: Won and Lost spread over the past 12 months (enough for the charts to show a believable trend), open deals closing over the next 4 months, and 6-8 open deals already past their close date.
  - 400 activities over the past 6 months, including stage-change entries matching each deal's history, about 10 follow-ups overdue, 3 due today and 10 due in the next week.
  - Realistic names, emails matching the company domain, plausible deal names ("Acme - 50 seat licence"), values from $2,000 to $250,000.
- R71. A separate generator (`npm run seed -- --large`) loads the R7 volume for performance testing.

## Design

### Architecture

```
browser
  React + Vite (frontend/, port 5173)
    TanStack Query  ->  /api/*  (Vite dev proxy)
                         |
                         v
  FastAPI (backend/, port 8000)
    routers -> services (business rules) -> SQLAlchemy Core -> SQLite (data/accountable.db)
```

- The frontend never computes totals that the server owns (dashboard figures, table counts). The pipeline computes its column totals on the client from the cards it has, so they change instantly on drop.
- Business rules (R10-R12, R15) live in backend services, one place, called by every endpoint that changes a stage.

### Repo layout

```
package.json            npm scripts, workspaces: ["frontend"]
pyproject.toml, uv.lock
backend/
  app/
    main.py             FastAPI app, CORS off (same origin through proxy)
    db.py               engine, metadata, table definitions
    schemas.py          Pydantic models
    routers/            organizations, contacts, deals, activities, pipeline, dashboard
    services/           deal_service (stage change rules), delete_service, dashboard_service
    seed/               sample data generator
  tests/
frontend/
  src/
    api/                typed fetch functions, query keys
    components/         DataTable, Drawer, ConfirmDialog, Badge, Timeline, StatCard, ...
    pages/              Dashboard, Organizations, OrganizationDetail, Contacts, ...
    theme/              tokens.css, fonts
e2e/
data/                   SQLite file (git-ignored)
```

### Libraries

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables | TanStack Table (manual sorting and pagination, server-driven) |
| Charts | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Forms and validation | React Hook Form + Zod |
| Dialogs, menus, drawers, tooltips | Radix UI primitives |
| Icons | Lucide |
| Dates | date-fns |
| Fonts (offline) | `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` |
| Toasts | Sonner |
| Running backend and frontend together | concurrently |
| Backend | FastAPI, SQLAlchemy Core, Pydantic, Uvicorn, Faker (seed) |

### Database

SQLite with foreign keys on (`PRAGMA foreign_keys=ON`), WAL mode. Money stored as integer cents. Dates as ISO strings.

| Table | Columns | Notes |
|---|---|---|
| organizations | id, name, website, industry, notes, created_at, updated_at | index on name |
| contacts | id, first_name, last_name, email, phone, job_title, organization_id (FK, ON DELETE SET NULL), status, created_at, updated_at | index on organization_id, status, last_name |
| deals | id, name, organization_id (FK, ON DELETE SET NULL, nullable at DB level), main_contact_id (FK, ON DELETE SET NULL), stage, value_cents, probability, close_date, position, created_at, updated_at | index on (stage, position), organization_id, main_contact_id, close_date |
| activities | id, type, contact_id (FK, ON DELETE CASCADE), deal_id (FK, ON DELETE CASCADE), description, occurred_at, follow_up_date, done, created_at, updated_at | check exactly one of contact_id, deal_id; index on contact_id, deal_id, (done, follow_up_date), occurred_at |

The "organization required" rule for deals is enforced by the API on create and edit; the column is nullable so R15's organization delete can blank it.

**Pipeline position**: `position` is a float. A dropped card gets the midpoint of its neighbours' positions (top: first minus 1; bottom: last plus 1). If a gap gets too small (under 1e-6), the server renumbers that column 1, 2, 3... in the same transaction. One write per move.

### API

JSON over `/api`. List endpoints take `q`, `sort` (field), `order` (`asc`/`desc`), `page`, `page_size`, plus filters, and return `{ items, total, page, page_size }`. Validation errors return 422 with field messages shown in the form.

| Method and path | Purpose |
|---|---|
| `GET/POST /api/organizations`, `GET/PATCH/DELETE /api/organizations/{id}` | CRUD; GET one includes contacts, deals and summary figures |
| `GET /api/organizations/{id}/delete-impact` | counts for the confirm dialog |
| `GET/POST /api/contacts` (filter `status`), `GET/PATCH/DELETE /api/contacts/{id}` | CRUD; GET one includes organization and deals |
| `GET /api/contacts/{id}/delete-impact`, `GET /api/contacts/{id}/timeline` | |
| `GET/POST /api/deals` (filter `stage`, `open`), `GET/PATCH/DELETE /api/deals/{id}` | PATCH with a new stage applies R10-R12 |
| `GET /api/deals/{id}/delete-impact`, `GET /api/deals/{id}/timeline` | |
| `POST /api/activities`, `PATCH/DELETE /api/activities/{id}` | `stage_change` can't be created, edited or deleted through the API |
| `GET /api/pipeline` (`closed_days=90` or `all`) | all cards grouped by stage, ordered by position |
| `POST /api/pipeline/move` `{ deal_id, stage, before_id, after_id }` | moves a card, applies R10-R12, returns the updated deal |
| `GET /api/dashboard` | all dashboard figures in one response |
| `GET /api/industries` | distinct industries for suggestions |

### Look and feel

#### Chosen design

The owner chose **mockup A** (`docs/mockups/a-dashboard.html`, `docs/mockups/a-pipeline.html`) on 2026-12-01. It is the closest to this spec as written: a white sidebar that keeps the record tables in view, an Instrument Serif greeting as the one accent, four plain stat cards, and the pipeline as horizontal bars beside the line chart, so every figure is easy to scan. The rest of this section describes mockup A. Where the mockup and this section disagree, this section wins.

What mockup A adds to the original design:

- Dashboard header: the greeting, today's date under it in `--ink-muted`, and an "Add deal" button on the right.
- Stat cards: a short line under each figure ("50 open deals", "Value times probability of close", "-5.2% on October" with the change in Raspberry text shade when down and Sea Green text shade when up, "10 in October, 2 lost this month").
- Pipeline visual: one row per stage, a stage dot and name on the left, a bar whose length is the stage's value, and under the bar "$412,500 · 18 deals · exp. $41,250" in mono. The Won row says "last 90 days" instead of an expected figure.
- Follow-ups: grouped under small-caps headings OVERDUE (Raspberry text shade), DUE TODAY and UPCOMING; each item has a checkbox, the description, the linked contact or deal in Cerulean text shade (links are Cerulean text shade throughout), and the follow-up date on the right in mono (Raspberry text shade when overdue).
- Recent activity: each row has a small tinted icon square (arrow for stage changes, phone, mail, note), the description, the linked record, and the time on the right ("Today, 10:42").
- Pipeline header: the title, then Open deals, Open value and Expected revenue figures, a "Show all closed" switch, a "Search deals" box that filters the cards on the board, and "Add deal".
- Pipeline columns: header with stage dot, name and a count pill, then value and "exp. $41,250" (Won and Lost: "last 90 days"). "Add deal" sits at the bottom of each column. A column shows its first 4 cards, then an "N more" button that shows 20 more at a time, as in the mockup, so the board fits on one screen. The column header always counts every deal. Drawing thousands of draggable cards at once also made the board slow (R7). Cards show the deal name without the organization in front ("50 seat licence"), since the organization is on the next line; the full name shows on hover.
- Late badge: a filled pill using the Raspberry text shade `#C42552` with white text, so it passes contrast (concern 2).

#### Colors

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F0F4F5` | page background |
| `--panel` | `#FFFFFF` | panels, cards, table, drawer |
| `--ink` | Midnight `#073B4C` | text, headings |
| `--ink-muted` | `#4F6D77` | secondary text, column headings (5.0:1 on bg) |
| `--line` | `#E1E8EA` | table row dividers only |
| `--primary` | Sea Green `#06D6A0` | primary buttons (Midnight text), active nav, Won revenue series |
| `--primary-text` | `#047A5C` | Sea Green as text and links (5.3:1 on white) |
| `--secondary` | Marigold `#FFC145` | chart series 2, Qualified |
| `--secondary-text` | `#8A5A00` | Marigold as text |
| `--tertiary` | Coral `#F78C6B` | chart series 3, Proposal |
| `--info` | Cerulean `#118AB2` | info, Negotiation; text shade `#0E7596` |
| `--alert` | Raspberry `#EF476F` | late, overdue, delete; text shade `#C42552` |

Rules from the brand: panels rounded (12px) with no outline, shadows very soft (`0 1px 2px rgba(7,59,76,.06)`) or none. No borders on one edge, no rule across the top of the page, gradients at most one, subtle, on the dashboard's line chart area fill.

#### Stage colors

| Stage | Color | Badge text |
|---|---|---|
| New | Sea Green | Midnight |
| Qualified | Marigold | Midnight |
| Proposal | Coral | Midnight |
| Negotiation | Cerulean | white, bold |
| Won | Midnight | white |
| Lost | `#8FA5AC` grey | Midnight |

Contact status badges: Lead Marigold, Qualified Cerulean, Customer Sea Green, all as soft tints (15% fill) with the darker text shade, so they don't compete with stage colors.

#### Typography

- Instrument Sans for everything: body 14px, table 14px, page titles 28px semibold, section headings 18px semibold.
- JetBrains Mono for money, percentages, counts, dates in tables and cards, with tabular figures so columns line up.
- Instrument Serif only for the occasional accent, such as the dashboard greeting line ("Good morning. Here's how sales are going.").

#### Layout

- Left sidebar, 232px, white panel: the Accountable wordmark, then Dashboard, Pipeline, Deals, Contacts, Organizations, each with a Lucide icon. Active item: Sea Green pill with Midnight text.
- Main area on `--bg`, 32px padding, max width 1440px. Page header row: title on the left, search and primary action on the right.
- Tables sit in a white rounded panel. Header row in muted small caps text, rows 48px, hover tint `#F6F9FA`, row dividers only (no outer border).
- Drawers slide in from the right, 480px, white, with Save (primary) and Cancel.
- Confirm dialogs centred, Delete button in Raspberry with white bold text.

#### Dashboard layout

```
+---------------------------------------------------------------+
| Good morning. Here's how sales are going.   (Instrument Serif) |
+-----------+-----------+-----------+-----------+
| Open      | Expected  | Won this  | Deals won |   stat cards, figures in
| pipeline  | revenue   | month     | this month|   JetBrains Mono 32px
+-----------+-----------+-----------+-----------+
| Revenue won, last 12 months (line)   | Pipeline funnel        |
|  Sea Green line, soft area fill      |  horizontal bars per   |
|                                      |  stage in stage colors |
+--------------------------------------+------------------------+
| Deals won and lost per month (bar)   | Follow-ups             |
|  Sea Green won, grey lost            |  Overdue / Today /     |
|                                      |  Upcoming, Mark done   |
+--------------------------------------+------------------------+
| Recent activity (full width, latest 10)                       |
+---------------------------------------------------------------+
```

Charts: no gridline clutter (horizontal gridlines only, light), axis labels in `--ink-muted`, money axis as `$40k`, tooltips in white panels with full figures (`$41,250`).

#### Pipeline layout

Six columns, horizontally scrollable when the window is narrow. Each column is a light panel (`#E6EDEF`) with a header showing a stage color dot, name, count, total value and expected revenue. Cards are white, 12px radius, with the deal name semibold, organization below, value in mono at the bottom left, probability and close date at the bottom right. A late card shows a Raspberry "Late" badge and its close date in Raspberry text shade. The dragged card lifts with a stronger shadow; the drop spot shows as a gap.

#### Tone

Plain labels: "Add deal", "Log activity", "Mark done", "Delete". No exclamation marks. Empty states say what's missing and what to do. Errors say what went wrong and how to fix it ("Enter a deal name").

## Order of work

Seven phases. Each one ends in something that runs and can be checked, and its tests (listed under [Proof](#proof)) pass before the next phase starts. Update `docs/STATUS.md` at the end of each phase.

### Phase 0: Decisions

- The owner answers the concerns at the top, or accepts the proposals.
- The owner picks a mockup in `docs/mockups/` (A, B or C, or a mix). The Look and feel section is updated to match.

Done when: no concern is still open and the Look and feel section describes one design.

### Phase 1: Skeleton

- Root `package.json` with the `frontend` workspace and the `dev`, `test` and `seed` scripts. `pyproject.toml` and `uv.lock` at the root.
- FastAPI app with a health endpoint. Vite + React app that calls it through the dev proxy.
- Database tables (SQLAlchemy Core), created on first start. Test database chosen by an environment variable.
- Test runners wired up: pytest, Vitest, Playwright with installed Chrome, all run by `npm test`.
- `docs/STATUS.md` says how to install and run.

Done when: on a fresh clone, `npm install` then `npm run dev` opens a page that shows "API connected", on Windows and on Mac or Linux; `npm test` runs one trivial test of each kind.

### Phase 2: Data and API

- Sample data generator (R70) and the large generator (R71). `npm run seed` resets the data.
- All endpoints in the API table: list with search, sort, pagination and filters; create, read, update, delete; delete impact; timelines; pipeline and move; dashboard.
- Business rules in services: stage change (R10-R12), late deals (R13), expected revenue (R14), delete rules (R15-R16), card positions.

Done when: every endpoint works against the sample data and all backend unit tests pass, including the performance test on the large dataset. No UI work yet beyond the skeleton.

### Phase 3: App shell and tables

- Theme tokens, bundled fonts, sidebar or top navigation (per the chosen mockup), routing.
- Shared parts: data table (server-driven), search box, drawer form, confirm dialog, badges, money and date formatting.
- Organizations, Contacts and Deals tables with add, edit, delete, search, sort, pagination, status and stage filters, and state kept in the URL (R20-R27).

Done when: all three tables work end to end against the real API, and changes survive a refresh and a restart.

### Phase 4: Record pages, activities and timelines

- Organization, contact and deal pages (R30-R32).
- Log, edit and delete activities; follow-up dates and Mark done (R40-R42).
- Timelines, with deal activities shown on the main contact's timeline and stage-change entries (R33).

Done when: every record links to the records related to it, and an activity logged on a deal shows on both the deal and its main contact.

### Phase 5: Pipeline

- Board with six columns, cards, column and board totals, late badges (R50-R51, R53).
- Drag between and within columns with dnd-kit, optimistic update and rollback, keyboard moves (R52, R55).
- Add deal in a column (R54), Won and Lost limited to the last 90 days with Show all (R50).

Done when: moves survive a refresh, totals change the moment a card drops, and the stage-change rules are visible on the deal page and in the deals table.

### Phase 6: Dashboard

- Headline figures, line chart, bar chart, funnel, follow-ups, recent activity (R60-R63), following the chosen mockup.
- Show it to the owner as soon as it renders with sample data (concern 13), and adjust before moving on.

Done when: the owner is happy with the direction, and the figures match the database (checked by the tests).

### Phase 7: Hardening and sign-off

- Full end-to-end suite green. Performance check with the large dataset in the browser (R7).
- Accessibility and polish pass: keyboard focus, empty states, error messages, console clean.
- Manual walkthrough in Chrome, Edge, Firefox and Safari (success criteria 8 and 10).
- Owner walkthrough and sign-off.

Done when: the owner signs off.

## Risks

| Risk | Impact | Likelihood | What we do about it |
|---|---|---|---|
| `npm run dev` behaves differently on Windows (paths, killing both processes, `uv` not on PATH) | Criterion 1 fails for the owner | Medium | Phase 1 is checked on Windows first. Use `concurrently` with `--kill-others`, no shell-specific syntax in scripts, a clear message if `uv` is missing |
| Drag and drop is flaky in automated tests | Pipeline tests fail at random or get skipped | High | Drive dnd-kit through its keyboard sensor in tests as well as pointer drags with explicit mouse steps; check the result through the API as well as the screen |
| Card order gets corrupted (two cards with the same position, gaps too small) | Cards jump after refresh | Medium | Float positions with server-side renumbering in the same transaction; unit tests for repeated moves to the same spot |
| Optimistic pipeline update and the server disagree | Totals show one thing, a refresh shows another | Medium | Server returns the updated deal; client replaces its copy with it; rollback and a message on failure; tested |
| Dashboard figures drift from the data (month boundaries, time zones, won deals with future dates) | Criterion 6 fails, owner loses trust | Medium | All figures computed on the server from one function per figure; dates stored as plain dates; tests against a fixed fixture with known answers |
| Slow tables or pipeline with a few thousand records | Criterion 9 fails | Low to medium | Server-side search, sort and pagination; indexes from the Database section; Won and Lost limited to 90 days on the board; performance test on the large dataset from Phase 2 |
| Tests touch the real database | Owner's data is lost | Low, but serious | Test database path set by an environment variable; the test setup refuses to run if it points at `data/accountable.db` |
| "Visually stunning" is subjective | Late rework at sign-off | Medium | Owner picks a mockup in Phase 0 and sees the real dashboard in Phase 6, before the final phase |
| Safari can't be checked without a Mac | Criterion 10 is partly unproven | Depends on the owner | Use Playwright WebKit as a stand-in and say so at sign-off; owner decides if that is enough |
| Sample data looks stale if seeded long ago | Late and overdue lists look odd | Low | Seed dates are relative to the day it runs; `npm run seed` refreshes |
| Brand colors are hard to tell apart (Marigold next to Coral) and faint on white | Charts are hard to read for some people | Medium | Every stage is labelled by name next to its color; darker text shades from the Colors table |

## Proof

Tests run with `npm test`, against their own database. Each test names the requirement or success criterion it proves.

### Backend unit tests (pytest)

Records and validation
- Creating an organization, contact, deal and activity with valid data saves it; missing required fields return 422 with field messages (Records).
- A deal can't be created or edited without an organization (Records).
- An activity must be linked to exactly one of contact or deal.
- A `stage_change` activity can't be created, edited or deleted through the API (concern 7).

Stage change rules
- Changing a deal's stage sets its probability to the new stage's usual value, for every stage (R10).
- Changing a stage logs "Moved from {old} to {new}" on the deal (R10).
- A hand-set probability is kept on other edits and replaced on the next stage change (R11).
- Moving within the same column changes neither probability nor stage and logs nothing (R11).
- Moving to Won makes a lead or qualified main contact a customer; a deal with no main contact moves to Won without error; moving out of Won leaves the contact a customer (R12, concern 9).

Calculations
- A deal is late only when it's open and its close date is before today; Won and Lost deals are never late (R13).
- Expected revenue per deal and the open totals exclude Won and Lost (R14).

Deleting
- Deleting an organization keeps its contacts and deals with a blank organization (R15).
- Deleting a contact keeps their deals with a blank main contact and deletes the activities logged on the contact (R15).
- Deleting a deal deletes its activities, including stage-change entries (R15).
- Delete impact returns the right counts for each kind of record (R15).
- A failure partway through a delete leaves nothing changed (R16).

Lists
- Search matches each listed field, ignoring case, across all pages (R21, R22).
- Sorting works on every sortable column in both directions (R21).
- Pagination returns the right slice and total (R21).
- Contact status filter and deal stage and open filters return the right records (R23, R24).

Timelines
- A deal's timeline lists its activities newest first (R33).
- A contact's timeline includes their own activities and those of deals where they're the current main contact, newest first; changing the main contact moves the deal's activities to the new contact (R41, concern 8).

Pipeline positions
- A card dropped between two cards gets a position between them; at the top or bottom, before the first or after the last (R52).
- Repeated drops into the same spot trigger renumbering and keep the order correct (R52).
- A move to another column applies the stage change rules (R52).

Dashboard
- Against a fixed fixture, every figure has the expected value: open value, expected revenue, revenue and deals won this month and last month, revenue won per month, deals won and lost per month, funnel values and counts (R61, criterion 6).
- A won deal counts in the month of its close date (R62).
- Follow-ups are grouped into overdue, due today and upcoming (next 7 days); done follow-ups and later ones are left out (R42, concern 10).
- Recent activity returns the latest 10, including stage changes (R61).

Seed and setup
- A new database is created and seeded on first start (R2).
- Seeding twice gives the same data (R70).
- The seed has every contact status, every stage, late deals, Won and Lost spread over 12 months, and overdue, today and upcoming follow-ups (R70).
- The test setup refuses to run against `data/accountable.db` (Risks).

Performance
- With the large dataset (R71): list, search and sort for each table, the pipeline and the dashboard each respond in under 300 ms (R7, criterion 9).

### Frontend unit tests (Vitest)

- Money formatting: `$12,500`, `$0`, short axis form `$40k` and `$1.2M` (Tone).
- Date formatting and the late check for display (R13).
- Column and board totals computed from the cards on the board, before and after a move (R53).
- Optimistic move: the card moves and totals change at once; on a failed save the card goes back and a message shows (R53).
- Position helper picks the neighbours for a drop at the top, middle and bottom of a column (R52).
- Deal form: required fields, value of 0 or more, probability 0-100, organization required (R26).
- Contact form: email format checked only if given.
- Table state is read from and written to the URL: search, sort, filter, page (R25).
- Confirm dialog shows the right wording and counts for each kind of record (R15).
- Timeline renders newest first, hides Edit and Delete on stage changes, shows "On deal" links on a contact timeline (R33).
- Follow-up list groups items and Mark done removes one (R42).

### End-to-end tests (Playwright, installed Chrome)

The tests start the app themselves on the test database, reseeded before each file.

1. **Start**: opening the app lands on the dashboard with figures, both charts, the funnel, follow-ups and recent activity, all showing data (criterion 1, R60-R61).
2. **Organizations**: add, find by search, sort by a column, edit, then reload and restart the backend; changes are still there (criterion 2).
3. **Contacts**: same as 2, plus adding a lead with no organization, and the status filter (criteria 2 and 3).
4. **Deals**: same as 2, plus the late badge on a late deal (criteria 2 and 4).
5. **Pagination**: moving to page 2 and searching for a record that's only on a later page finds it (R21).
6. **Delete organization**: the dialog names the counts; after deleting, its contacts and deals still exist with no organization (criterion 2, R15).
7. **Delete contact**: their deals remain with no main contact; their activities are gone (R15).
8. **Delete deal**: its activities are gone (R15).
9. **Record pages**: an organization shows its contacts and deals; a contact shows their organization and deals; a deal shows its organization and main contact (criterion 3).
10. **Drag to another column**: the stage and probability change on the card, the deal page and the deals table; a stage-change entry appears on the deal timeline and in recent activity; column and board totals change straight away (criteria 4 and 5).
11. **Drag within a column and between positions**: a card dropped in the middle of its own column, and in the middle of another column, stays exactly there after a reload (criterion 4).
12. **Move to Won**: the main contact becomes a customer, and the dashboard's won figures and charts include the deal (criteria 4 and 6).
13. **Add deal in a column**: the new deal starts at that column's stage and probability (criterion 4).
14. **Hand-set probability**: edit a deal's probability, reload, it's kept; drag to another stage, it resets (R11).
15. **Activity on a deal**: log a call with a follow-up date; it appears on the deal's timeline and its main contact's timeline, newest first, and on the dashboard as due or upcoming (criterion 5).
16. **Activity on a contact**: it appears only on that contact (criterion 5).
17. **Mark done**: marking a follow-up done on the dashboard removes it from the dashboard and shows it done on the timeline (criterion 5).
18. **Edit and delete activity**: both work; a stage-change entry has neither option (concern 7).
19. **Reset**: after making changes, running the seed command brings back the sample data (criterion 2).
20. **Keyboard move**: a card can be moved to another column with the keyboard (R55).
21. **Console**: every test fails if the browser console logs an error (criterion 8, R8).

### Manual checks before sign-off

Tests can't prove these, so they're checked by hand and noted in `docs/STATUS.md`:

- Install and run from a fresh clone on Windows and on Mac or Linux, following only `docs/STATUS.md` (criterion 1).
- Use every section and action in Chrome, Edge, Firefox and Safari, each screen checked by eye, console open (criteria 8 and 10).
- With the large dataset loaded, tables, search and the pipeline feel instant (criterion 9).
- The owner walks through it and signs off, including on whether the dashboard is visually stunning (criteria 7 and 8).
