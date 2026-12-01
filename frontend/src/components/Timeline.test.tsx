// F9: newest first; no Edit or Delete on stage changes; "On deal" links on a contact's timeline; Mark done on follow-ups (R33).
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Activity } from "../api/types";
import { mockApi, renderWithProviders } from "../test/renderWithProviders";
import { Timeline } from "./Timeline";

function activity(fields: Partial<Activity> & Pick<Activity, "id" | "description" | "occurred_at">): Activity {
  return {
    type: "note",
    contact_id: 1,
    deal_id: null,
    contact_name: "Jane Smith",
    deal_name: null,
    follow_up_date: null,
    done: false,
    editable: true,
    ...fields,
  };
}

const entries: Activity[] = [
  activity({ id: 1, description: "Oldest note", occurred_at: "2026-10-01T09:00:00" }),
  activity({
    id: 2,
    type: "stage_change",
    description: "Moved from New to Qualified",
    occurred_at: "2026-11-10T09:00:00",
    contact_id: null,
    deal_id: 7,
    deal_name: "Acme renewal",
    editable: false,
  }),
  activity({
    id: 3,
    type: "call",
    description: "Call back about terms",
    occurred_at: "2026-11-05T09:00:00",
    follow_up_date: "2026-11-20",
  }),
];

test("entries are newest first, stage changes can't be edited, deal entries link to the deal", () => {
  mockApi({});
  renderWithProviders(<Timeline entries={entries} showDealLinks logTarget={{ contactId: 1 }} emptyMessage="Nothing yet" />);
  const items = screen.getAllByTestId("timeline-entry");
  expect(items.map((item) => within(item).getByText(/note|Moved|Call/i, { selector: ".timeline-description" }).textContent)).toEqual([
    "Moved from New to Qualified",
    "Call back about terms",
    "Oldest note",
  ]);
  expect(within(items[0]).queryByRole("button", { name: /Edit activity/ })).toBeNull();
  expect(within(items[0]).queryByRole("button", { name: /Delete activity/ })).toBeNull();
  expect(within(items[0]).getByRole("link", { name: "Acme renewal" })).toHaveAttribute("href", "/deals/7");
  expect(within(items[1]).getByRole("button", { name: "Edit activity: Call back about terms" })).toBeInTheDocument();
  expect(within(items[2]).getByRole("button", { name: "Delete activity: Oldest note" })).toBeInTheDocument();
});

test("a follow-up has a Mark done checkbox that saves", async () => {
  const calls = mockApi({ "PATCH /api/activities/3": () => ({ ...entries[2], done: true }) });
  renderWithProviders(<Timeline entries={entries} logTarget={{ contactId: 1 }} emptyMessage="Nothing yet" />);
  const checkbox = screen.getByRole("checkbox", { name: "Mark done: Call back about terms" });
  expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  await userEvent.click(checkbox);
  expect(calls.find((call) => call.method === "PATCH")?.body).toEqual({ done: true });
});

test("no deal links on a deal's own timeline, and an empty timeline says so", () => {
  mockApi({});
  const { unmount } = renderWithProviders(<Timeline entries={entries} logTarget={{ dealId: 7 }} emptyMessage="Nothing yet" />);
  expect(screen.queryByText(/On deal/)).toBeNull();
  unmount();
  renderWithProviders(<Timeline entries={[]} logTarget={{ dealId: 7 }} emptyMessage="Nothing logged yet." />);
  expect(screen.getByText("Nothing logged yet.")).toBeInTheDocument();
});
