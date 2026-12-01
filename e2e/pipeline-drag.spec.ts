// E10: dragging a card to another column changes its stage and probability everywhere, logs the stage change,
// and the column and board totals change straight away (criteria 4, 5).
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";
import { card, column, columnOrder, dragCard, moneyIn, waitForBoard } from "./helpers/pipeline";
import { search } from "./helpers/ui";

test.beforeAll(() => reseed());

type Deal = { id: number; name: string; value_cents: number; main_contact_id: number | null };

test("E10: drag a New card to Negotiation", async ({ page }) => {
  await page.goto("/pipeline");
  await waitForBoard(page);
  const name = (await columnOrder(page, "New"))[0];
  const deal = (await api<{ items: Deal[] }>(`/api/deals?q=${encodeURIComponent(name)}`)).items.find((item) => item.name === name)!;

  const newValue = await moneyIn(column(page, "New").getByTestId("column-value"));
  const negotiationValue = await moneyIn(column(page, "Negotiation").getByTestId("column-value"));
  const boardExpected = await moneyIn(page.getByTestId("board-expected"));
  const dollars = deal.value_cents / 100;

  await dragCard(page, card(page, name), column(page, "Negotiation").getByTestId("deal-card").first(), "above");

  await expect(card(page, name)).toContainText("75%");
  expect(await columnOrder(page, "Negotiation")).toContain(name);
  expect(await moneyIn(column(page, "New").getByTestId("column-value"))).toBe(newValue - dollars);
  expect(await moneyIn(column(page, "Negotiation").getByTestId("column-value"))).toBe(negotiationValue + dollars);
  // Expected revenue grows by value x (75% - 10%), give or take a dollar of rounding.
  expect(Math.abs((await moneyIn(page.getByTestId("board-expected"))) - (boardExpected + dollars * 0.65))).toBeLessThanOrEqual(1);

  // The deal page shows the new stage, probability and the stage-change entry.
  await card(page, name).click();
  await expect(page).toHaveURL(new RegExp(`/deals/${deal.id}$`));
  const details = page.getByRole("region", { name: "Details" });
  await expect(details).toContainText("Negotiation");
  await expect(details).toContainText("75%");
  await expect(page.getByRole("region", { name: "Timeline" }).getByTestId("timeline-entry").first()).toContainText(
    "Moved from New to Negotiation",
  );

  // The deals table shows both.
  await page.goto("/deals");
  await search(page, "Search deals", name);
  const row = page.getByRole("table", { name: "Deals" }).locator("tbody tr").first();
  await expect(row).toContainText("Negotiation");
  await expect(row).toContainText("75%");

  // Recent activity on the dashboard.
  await page.goto("/");
  await expect(page.getByTestId("recent-activity").first()).toContainText("Moved from New to Negotiation");
  await expect(page.getByTestId("recent-activity").first()).toContainText(name);
});
