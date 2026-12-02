// F16: follow-ups are grouped as overdue, due today and upcoming; Mark done removes one at once (R42).
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Activity } from "../api/types";
import { mockApi, renderWithProviders } from "../test/renderWithProviders";
import { FollowUpList } from "./FollowUpList";

function followUp(id: number, description: string, date: string, link: Partial<Activity>): Activity {
  return {
    id,
    type: "call",
    contact_id: null,
    deal_id: null,
    contact_name: null,
    deal_name: null,
    description,
    occurred_at: "2026-11-10T09:00:00",
    follow_up_date: date,
    done: false,
    editable: true,
    ...link,
  };
}

const followUps = {
  overdue: [followUp(1, "Call back about renewal terms", "2026-11-14", { deal_id: 7, deal_name: "Acme renewal" })],
  due_today: [followUp(2, "Discovery call", "2026-11-18", { contact_id: 3, contact_name: "Tom Okafor" })],
  upcoming: [followUp(3, "Demo for finance", "2026-11-22", { contact_id: 4, contact_name: "Ann Lee" })],
};

test("groups follow-ups and links each to its deal or contact", () => {
  mockApi({});
  renderWithProviders(<FollowUpList followUps={followUps} />);
  const overdue = screen.getByRole("group", { name: "Overdue" });
  expect(within(overdue).getByText("Call back about renewal terms")).toBeInTheDocument();
  expect(within(overdue).getByRole("link", { name: "Acme renewal" })).toHaveAttribute("href", "/deals/7");
  expect(within(screen.getByRole("group", { name: "Due today" })).getByRole("link", { name: "Tom Okafor" })).toHaveAttribute(
    "href",
    "/contacts/3",
  );
  expect(within(screen.getByRole("group", { name: "Upcoming" })).getByText("22 Nov")).toBeInTheDocument();
});

test("Mark done saves and removes the item straight away", async () => {
  const calls = mockApi({ "PATCH /api/activities/1": () => ({ ...followUps.overdue[0], done: true }) });
  renderWithProviders(<FollowUpList followUps={followUps} />);
  await userEvent.click(screen.getByRole("checkbox", { name: "Mark done: Call back about renewal terms" }));
  expect(screen.queryByText("Call back about renewal terms")).toBeNull();
  expect(screen.queryByRole("group", { name: "Overdue" })).toBeNull();
  expect(calls.find((call) => call.method === "PATCH")?.body).toEqual({ done: true });
});

test("nothing due says so", () => {
  mockApi({});
  renderWithProviders(<FollowUpList followUps={{ overdue: [], due_today: [], upcoming: [] }} />);
  expect(screen.getByText(/Nothing due in the next week/)).toBeInTheDocument();
});
