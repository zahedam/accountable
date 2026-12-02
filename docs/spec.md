# Spec: Accountable

What Accountable is and how it works today. This is the description of the whole product: when a change adds, removes or alters behaviour, it updates this file as part of the change. Stack from `docs/TECH_STACK.md`, look from the `brand` skill.

Requirement numbers (R1, R10...) and decision numbers are cited by the code and tests, so they stay stable. New requirements get new numbers; removed ones are not reused.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer, that does the everyday CRM essentials well. It should feel sharp, modern and professional, and be a pleasure to use.

Users and scale:

- One salesperson, using Accountable on their own computer every day.
- Up to a few thousand records: hundreds of organizations and a few thousand contacts, deals and activities.
- No other systems are involved.

Five sections:

- **Dashboard**, the landing page: how sales are going at a glance.
- **Organizations**: the companies we do business with.
- **Contacts**: the people we deal with, including leads and customers.
- **Deals**: the potential sales.
- **Pipeline**: the deals as cards on a board, one column per stage.

Not in the product today: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; access from other computers.

## Decisions

Rules settled with the owner that shape the requirements below. The code and tests cite them as "concern N".

1. **Stage colors.** The four open stages take the first four brand colors in order (Sea Green, Marigold, Coral, Cerulean), Won takes Midnight, Lost takes a neutral grey, and Raspberry is kept for alerts (late deals, overdue follow-ups) so it always means "needs attention". See [Stage colors](#stage-colors).
2. **Contrast.** Brand colors are used as fills and chart marks; darker shades (listed in [Colors](#colors)) are used for small text and for small badges with white text. Raspberry and Cerulean fills with white text are used only at 14px bold or larger.
3. **Fonts offline.** The brand fonts are bundled with `@fontsource` packages, so the app needs no internet connection.
4. **Money.** Shown as `$12,500` everywhere. Big dashboard figures add "USD" as a small label.
5. **Sample data dates.** The seed builds all dates relative to the day it runs. `npm run seed` refreshes stale data.
6. **Won deal with a future close date.** Moving to Won doesn't change the close date, and the dashboard counts a won deal in its close-date month. When a deal moves to Won and its close date is in the future, a small, non-blocking prompt appears on the card or deal page: "Close date is 15 Jan 2027. Set it to today?" with Set to today / Keep. Nothing changes unless the user clicks.
7. **Stage-change entries.** Stored as activities of a fourth, system type (`stage_change`) that can't be edited or deleted, so the history stays honest. They are deleted with their deal.
8. **Whose timeline a deal activity shows on.** Worked out when the timeline is read, not copied when the activity is saved. If a deal's main contact changes, the deal's activities move to the new contact's timeline. Stage-change entries also show on the main contact's timeline.
9. **Moving a deal out of Won.** The contact stays a customer. Status only ever moves up automatically.
10. **Follow-up groups.** Overdue means the follow-up date is before today; due today is today; upcoming is the next 7 days. Later follow-ups appear in the timeline but not on the dashboard.
11. **One command to start.** After a one-time `npm install`, `npm run dev` checks the prerequisites (Node 24+, uv), syncs the Python environment and creates the database as part of starting.
12. **Browser coverage.** Automated tests use installed Chrome. Firefox, Safari and Edge are checked by hand.
13. **The look is the owner's call.** Whether the dashboard is visually stunning is decided by the owner looking at the real app.

## Requirements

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

Four kinds of record. Required fields are marked *.

**Organization**: a company we do business with. Name*, website, industry, notes. Name max 200 chars. Website stored as entered; shown as a link (adds `https://` if missing). Industry is free text with suggestions from existing values. An organization has many contacts and many deals.

**Contact**: a person we deal with. First name*, last name, email, phone, job title, organization (optional, so a fresh lead can be added without one), status* (`lead`, `qualified`, `customer`; default `lead`). Email checked for a valid format if given; not required to be unique. A lead is a contact with the lead status, so there's no separate list of leads.

**Deal**: a potential sale. Name*, organization*, main contact (optional; any contact, but the picker lists contacts at the deal's organization first), stage* (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`; default `New`), value* (US dollars, whole cents, 0 or more), probability of close* (0-100, whole number), close date* (expected, or actual once closed), position (order within its pipeline column, not shown).

**Activity**: something that happened, or needs to happen, with a contact or deal. Type* (`note`, `call`, `email`, and the system type `stage_change`), linked to exactly one of contact or deal*, description*, occurred at* (date and time, default now), follow-up date (optional), done (default false; only meaningful with a follow-up date).

Usual probability of close per stage: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.

### Business rules

- R10. When a deal's stage changes (from the pipeline, the deal form, the stage stepper or anywhere else), its probability is set to the new stage's usual value, and a `stage_change` activity "Moved from {old} to {new}" is logged on the deal, dated now.
- R11. A probability edited by hand is kept until the stage next changes. Moving a card within its own column doesn't change the probability.
- R12. When a deal moves to Won and it has a main contact whose status isn't `customer`, that contact becomes `customer`. Moving out of Won leaves the contact a customer (decision 9).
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
- R24. Deals have a stage filter (All, Open, each stage). Default is All. The default sort is close date, newest first.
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
- R33. **Timeline**: newest first by occurred at. Shows type icon, description, date, and for follow-ups the follow-up date with a "Mark done" checkbox. On a contact's timeline, entries logged on a deal show "On deal: {deal name}" as a link. Notes, calls and emails have Edit and Delete; stage changes don't (decision 7).

### Activities and follow-ups

- R40. An activity can be logged from a contact page or deal page, in a drawer: type, description, occurred at, optional follow-up date.
- R41. A deal's activity shows on the deal's timeline and the current main contact's timeline (decision 8). A contact's activity shows only on that contact.
- R42. A follow-up that isn't done shows on the dashboard as overdue, due today or upcoming (decision 10). Marking it done (on the dashboard or a timeline) removes it from the dashboard straight away.

### Pipeline

- R50. One column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost. Won and Lost columns show deals closed in the last 90 days by default, with a "Show all closed" switch, so the board stays quick; a column with older deals hidden says how many ("12 older not shown").
- R51. Each card shows deal name, organization, value, probability, close date, and a Late badge when late.
- R52. Dragging a card to another column changes its stage (with R10-R12). Dragging within a column or to a spot in another column puts it exactly where it was dropped. The order survives a refresh.
- R53. The page header shows the total value and expected revenue of open deals. Each column header shows its count, total value and expected revenue. All figures update the moment a card is dropped (optimistic update; rolled back with a message if the save fails).
- R54. Each column has an "Add deal" button that opens the deal drawer with that stage set. The new card goes to the top of the column.
- R55. Cards can also be moved with the keyboard; left and right arrows move a card to the next column.
- R56. Clicking a card opens the deal page.
- R57. A "Search deals" box in the header filters the cards on the board.

### Dashboard

- R60. The landing page (`/`).
- R61. Shows, from figures computed on the server from the live data:
  - Headline figures: open pipeline value, expected revenue, revenue won this month (with change vs last month), deals won this month.
  - **Line chart**: revenue won per month, last 12 months.
  - **Bar chart**: deals won per month, last 12 months, with deals lost alongside in a muted color.
  - **Pipeline funnel**: one bar per open stage (New to Negotiation) plus Won in the last 90 days, length by value, labeled with deal count, value and expected revenue.
  - **Follow-ups**: overdue (Raspberry), due today, upcoming; each with contact or deal link and a Mark done checkbox.
  - **Recent activity**: latest 10 activities of all types, including stage changes, with links.
- R62. A won deal counts in the month of its close date (decision 6).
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
- Business rules (R10-R12, R15) live in backend services, one place each. `deal_service.change_stage()` is the only code that changes a stage, called by both deal PATCH and pipeline move.
- Everything that compares with today calls `clock.today()` / `clock.now()` (the computer's local date), so tests can fix the date.

### Repo layout

```
package.json            npm scripts, workspaces: ["frontend"]
pyproject.toml, uv.lock
scripts/                prerequisite check, test runner
backend/
  seed.py               entry point for npm run seed
  app/
    main.py             FastAPI app; creates and seeds the database on first start
    config.py, clock.py database path (ACCOUNTABLE_DB_PATH), today and now
    db.py               engine, metadata, table definitions
    domain.py           stages, probabilities, late and expected revenue helpers
    schemas.py          Pydantic models
    routers/            organizations, contacts, deals, activities, pipeline, dashboard
    services/           deal, delete, position, timeline, dashboard, list_query
    seed/               sample and large data generators
  tests/
frontend/
  src/
    api/                typed fetch functions, query hooks
    components/         DataTable, Drawer, ConfirmDialog, Timeline, record forms, pipeline/, dashboard/
    forms/              Zod schemas for the forms
    pages/              Dashboard, Organizations, OrganizationDetail, Contacts, ...
    lib/                formatting, deal and pipeline helpers, delete messages, URL table state, links
    theme/              tokens, fonts, page styles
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

SQLite with foreign keys on (`PRAGMA foreign_keys=ON`), WAL mode and a busy timeout. Money stored as integer cents. Dates as ISO strings (`YYYY-MM-DD`).

| Table | Columns | Notes |
|---|---|---|
| organizations | id, name, website, industry, notes, created_at, updated_at | index on name |
| contacts | id, first_name, last_name, email, phone, job_title, organization_id (FK, ON DELETE SET NULL), status, created_at, updated_at | index on organization_id, status, last_name |
| deals | id, name, organization_id (FK, ON DELETE SET NULL, nullable at DB level), main_contact_id (FK, ON DELETE SET NULL), stage, value_cents, probability, close_date, position, created_at, updated_at | index on (stage, position), organization_id, main_contact_id, close_date |
| activities | id, type, contact_id (FK, ON DELETE CASCADE), deal_id (FK, ON DELETE CASCADE), description, occurred_at, follow_up_date, done, created_at, updated_at | check exactly one of contact_id, deal_id; index on contact_id, deal_id, (done, follow_up_date), occurred_at |

The "organization required" rule for deals is enforced by the API on create and edit; the column is nullable so R15's organization delete can blank it.

**Pipeline position**: `position` is a float. A dropped card gets the midpoint of its neighbours' positions (top: first minus 1; bottom: last plus 1). If a gap gets too small (under 1e-6), the server renumbers that column 1, 2, 3... in the same transaction. One write per move.

**Lists**: search escapes `LIKE` wildcards, so `%` and `_` match literally. Every sort adds `id` as a tie-break, so pages never repeat or skip rows.

### API

JSON over `/api`. List endpoints take `q`, `sort` (field), `order` (`asc`/`desc`), `page`, `page_size`, plus filters, and return `{ items, total, page, page_size }`. Validation errors return 422 with field messages shown in the form.

| Method and path | Purpose |
|---|---|
| `GET /api/health` | health check |
| `GET/POST /api/organizations`, `GET/PATCH/DELETE /api/organizations/{id}` | CRUD; GET one includes contacts, deals and summary figures |
| `GET /api/organizations/{id}/delete-impact` | counts for the confirm dialog |
| `GET/POST /api/contacts` (filter `status`), `GET/PATCH/DELETE /api/contacts/{id}` | CRUD; GET one includes organization and deals |
| `GET /api/contacts/{id}/delete-impact`, `GET /api/contacts/{id}/timeline` | |
| `GET/POST /api/deals` (filter `stage`, `open`), `GET/PATCH/DELETE /api/deals/{id}` | PATCH with a new stage applies R10-R12 |
| `GET /api/deals/{id}/delete-impact`, `GET /api/deals/{id}/timeline` | |
| `POST /api/activities`, `PATCH/DELETE /api/activities/{id}` | `stage_change` can't be created, edited or deleted through the API |
| `GET /api/pipeline` (`closed_days=90` or `all`) | all cards grouped by stage, ordered by position, with hidden counts |
| `POST /api/pipeline/move` `{ deal_id, stage, before_id, after_id }` | moves a card, applies R10-R12, returns the updated deal |
| `GET /api/dashboard` | all dashboard figures in one response |
| `GET /api/industries` | distinct industries for suggestions |

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The reference design is mockup A (`docs/mockups/a-dashboard.html`, `docs/mockups/a-pipeline.html`): a white sidebar, an Instrument Serif greeting as the one accent, four plain stat cards, and the pipeline as horizontal bars beside the line chart. Where the mockup and this section disagree, this section wins.

#### Dashboard details

- Header: the greeting, today's date under it in `--ink-muted`, and an "Add deal" button on the right.
- Stat cards: a short line under each figure ("50 open deals", "Value times probability of close", "-5.2% on October" with the change in Raspberry text shade when down and Sea Green text shade when up, "10 in October, 2 lost this month").
- Pipeline visual: one row per stage, a stage dot and name on the left, a bar whose length is the stage's value, and under the bar "$412,500 · 18 deals · exp. $41,250" in mono. The Won row says "last 90 days" instead of an expected figure.
- Follow-ups: grouped under small-caps headings OVERDUE (Raspberry text shade), DUE TODAY and UPCOMING; each item has a checkbox, the description, the linked contact or deal in Cerulean text shade (links are Cerulean text shade throughout), and the follow-up date on the right in mono (Raspberry text shade when overdue).
- Recent activity: each row has a small tinted icon square (arrow for stage changes, phone, mail, note), the description, the linked record, and the time on the right ("Today, 10:42").

#### Pipeline details

- Header: the title, then Open deals, Open value and Expected revenue figures, a "Show all closed" switch, a "Search deals" box, and "Add deal".
- Columns: header with stage dot, name and a count pill, then value and "exp. $41,250" (Won and Lost: "last 90 days"). A column shows its first 4 cards, then an "N more" button that shows 20 more at a time, so the board fits on one screen and stays quick (R7). "N more" and "Add deal" sit right under the cards. The column header always counts every deal.
- Cards show the deal name without the organization in front ("50 seat licence"), since the organization is on the next line; the full name shows on hover.
- Late badge: a filled pill using the Raspberry text shade `#C42552` with white text, so it passes contrast (decision 2).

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

Brand colors are hard to tell apart for some people (Marigold next to Coral) and faint on white, so stage names, legends, tooltips and screen-reader tables always carry the meaning too.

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

## Testing

`npm test` runs the backend (pytest), frontend (Vitest) and end-to-end (Playwright, installed Chrome) tests against their own database. Each test names the requirement or decision it proves. Things tests can't prove (fresh install on each OS, Firefox and Safari by hand, the owner's call on the look) are checked by hand and recorded in `docs/STATUS.md`.
