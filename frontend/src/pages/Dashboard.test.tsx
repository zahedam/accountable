// F17: the dashboard shows the server's figures, and empty data shows empty states rather than errors (R61).
import { screen, within } from "@testing-library/react";
import type { Dashboard as DashboardData } from "../api/types";
import { STAGES } from "../lib/deals";
import { mockApi, renderWithProviders } from "../test/renderWithProviders";
import Dashboard, { headlineNotes } from "./Dashboard";

function months(revenue: (index: number) => number) {
  return Array.from({ length: 12 }, (_, index) => {
    const month = new Date(2025, 11 + index, 1);
    return {
      month: `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`,
      label: month.toLocaleDateString("en-US", { month: "short" }),
      revenue_won_cents: revenue(index),
      deals_won: index % 3,
      deals_lost: index % 2,
    };
  });
}

const data: DashboardData = {
  today: "2026-11-18",
  headline: {
    open_pipeline_cents: 205_600_000,
    open_deal_count: 50,
    expected_revenue_cents: 84_880_000,
    won_this_month_cents: 29_645_000,
    won_last_month_cents: 31_270_000,
    won_change_percent: -5.2,
    deals_won_this_month: 9,
    deals_won_last_month: 10,
    deals_lost_this_month: 2,
  },
  monthly: months((index) => (index + 1) * 2_000_000),
  funnel: [...STAGES.slice(0, 4), "Won" as const].map((stage, index) => ({
    stage,
    deal_count: index + 1,
    value_cents: (index + 1) * 10_000_000,
    expected_revenue_cents: (index + 1) * 1_000_000,
    probability: 10,
  })),
  follow_ups: { overdue: [], due_today: [], upcoming: [] },
  recent_activity: [],
};

test("headline notes: open deals, change on last month, and deals won", () => {
  const notes = headlineNotes(data);
  expect(notes.openNote).toBe("50 open deals");
  expect(notes.changeText).toBe("-5.2%");
  expect(notes.changeDirection).toBe("down");
  expect(notes.lastMonth).toBe("October");
  expect(notes.wonNote).toBe("10 in October, 2 lost this month");
  expect(headlineNotes({ ...data, headline: { ...data.headline, won_change_percent: null } }).changeText).toBe(
    "Nothing won in October",
  );
});

test("stat cards, funnel and charts show the server's figures", async () => {
  mockApi({ "GET /api/dashboard": () => data, "GET /api/organizations-options": () => [], "GET /api/contacts-options": () => [] });
  renderWithProviders(<Dashboard />);
  expect(await screen.findByTestId("stat-open-pipeline")).toHaveTextContent("$2,056,000");
  expect(screen.getByTestId("stat-expected")).toHaveTextContent("$848,800");
  expect(screen.getByTestId("stat-won-month")).toHaveTextContent("$296,450USD");
  expect(screen.getByTestId("stat-deals-won")).toHaveTextContent("9");
  expect(screen.getByTestId("funnel-Proposal")).toHaveTextContent("$300,000 · 3 deals · exp. $30,000");
  expect(screen.getByTestId("funnel-Won")).toHaveTextContent("last 90 days");
  const revenueTable = within(screen.getByTestId("revenue-chart")).getByRole("table", { hidden: true });
  expect(within(revenueTable).getAllByRole("row", { hidden: true })).toHaveLength(13);
  expect(screen.getByText(/Nothing due in the next week/)).toBeInTheDocument();
  expect(screen.getByText("Nothing logged yet.")).toBeInTheDocument();
});
