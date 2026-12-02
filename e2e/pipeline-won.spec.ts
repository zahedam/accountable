// E12: moving a deal to Won makes its main contact a customer, and the dashboard's won figures and charts
// include it (criteria 4, 6). The deal's close date is in the future, so the close-date prompt appears (concern 6).
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";
import { card, column, dragCard, waitForBoard } from "./helpers/pipeline";

test.beforeAll(() => reseed());

type Deal = { id: number; name: string; value_cents: number; main_contact_id: number | null; close_date: string; is_late: boolean };
type Dashboard = { headline: { won_this_month_cents: number; deals_won_this_month: number }; monthly: { revenue_won_cents: number }[] };

test("E12: win a deal from the board", async ({ page }) => {
  const negotiation = await api<{ items: Deal[] }>("/api/deals?stage=Negotiation&page_size=100");
  const deal = negotiation.items.find((item) => item.main_contact_id && !item.is_late)!;
  await api(`/api/contacts/${deal.main_contact_id}`, { method: "PATCH", body: JSON.stringify({ status: "qualified" }) });
  const before = await api<Dashboard>("/api/dashboard");

  await page.goto("/pipeline");
  await waitForBoard(page);
  await dragCard(page, card(page, deal.name), column(page, "Won").getByTestId("deal-card").first(), "above");
  await expect(card(page, deal.name)).toContainText("100%");

  // The deal closes in the future, so offer to set the close date to today; accept.
  const prompt = page.getByRole("status").filter({ hasText: "Set it to today?" });
  await expect(prompt).toBeVisible();
  await prompt.getByRole("button", { name: "Set to today" }).click();
  await expect(page.getByText("Close date set to today")).toBeVisible();

  expect((await api<{ status: string }>(`/api/contacts/${deal.main_contact_id}`)).status).toBe("customer");

  await page.goto("/");
  await expect(page.getByTestId("stat-deals-won")).toHaveText(String(before.headline.deals_won_this_month + 1));
  const wonThisMonth = before.headline.won_this_month_cents + deal.value_cents;
  await expect(page.getByTestId("stat-won-month")).toContainText(`$${Math.round(wonThisMonth / 100).toLocaleString("en-US")}`);
  const after = await api<Dashboard>("/api/dashboard");
  expect(after.monthly[11].revenue_won_cents).toBe(before.monthly[11].revenue_won_cents + deal.value_cents);
});
