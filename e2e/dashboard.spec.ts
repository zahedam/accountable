// E1: opening the app lands on the dashboard with figures, both charts, the funnel, follow-ups and
// recent activity, all showing data that matches the server (criterion 1, R60, R61).
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";

test.beforeAll(() => reseed());

type Dashboard = {
  headline: { open_pipeline_cents: number; expected_revenue_cents: number; deals_won_this_month: number };
  follow_ups: { overdue: unknown[]; due_today: unknown[]; upcoming: unknown[] };
};

const money = (cents: number) => `$${Math.round(cents / 100).toLocaleString("en-US")}`;

test("E1: the dashboard shows every part with sample data", async ({ page }) => {
  const data = await api<Dashboard>("/api/dashboard");
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: /Here's how sales are going/ })).toBeVisible();

  await expect(page.getByTestId("stat-open-pipeline")).toHaveText(money(data.headline.open_pipeline_cents));
  await expect(page.getByTestId("stat-expected")).toHaveText(money(data.headline.expected_revenue_cents));
  await expect(page.getByTestId("stat-deals-won")).toHaveText(String(data.headline.deals_won_this_month));

  // Line chart and bar chart are drawn, with 12 months on each axis.
  const revenue = page.getByTestId("revenue-chart");
  await expect(revenue.locator(".recharts-area-curve")).toBeVisible();
  await expect(revenue.locator(".recharts-xAxis .recharts-cartesian-axis-tick")).toHaveCount(12);
  const bars = page.getByTestId("won-lost-chart");
  expect(await bars.locator(".recharts-bar-rectangle path").count()).toBeGreaterThan(12);

  for (const stage of ["New", "Qualified", "Proposal", "Negotiation", "Won"]) {
    await expect(page.getByTestId(`funnel-${stage}`)).toContainText("deal");
  }

  const followUps = page.getByRole("region", { name: "Follow-ups" });
  await expect(followUps.getByRole("group", { name: "Overdue" })).toBeVisible();
  await expect(followUps.getByRole("group", { name: "Due today" })).toBeVisible();
  await expect(followUps.getByRole("group", { name: "Upcoming" })).toBeVisible();
  const total = data.follow_ups.overdue.length + data.follow_ups.due_today.length + data.follow_ups.upcoming.length;
  await expect(followUps.getByRole("checkbox")).toHaveCount(total);

  await expect(page.getByTestId("recent-activity")).toHaveCount(10);

  // Hovering the line chart shows a tooltip with full figures.
  const box = (await revenue.locator(".recharts-surface").boundingBox())!;
  await page.mouse.move(box.x + box.width - 40, box.y + box.height / 2);
  await expect(page.locator(".chart-tooltip")).toContainText("Revenue won");
});
