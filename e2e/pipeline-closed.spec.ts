// E23: Won and Lost show the last 90 days; Show all closed shows older deals too (R50).
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";
import { column, columnOrder, waitForBoard } from "./helpers/pipeline";

test.beforeAll(() => reseed());

test("E23: older closed deals appear only with Show all closed", async ({ page }) => {
  const recent = await api<{ columns: { stage: string; deals: unknown[]; hidden_count: number }[] }>("/api/pipeline");
  const won = recent.columns.find((item) => item.stage === "Won")!;
  expect(won.hidden_count).toBeGreaterThan(0);

  await page.goto("/pipeline");
  await waitForBoard(page);
  expect(await columnOrder(page, "Won")).toHaveLength(won.deals.length);
  await expect(column(page, "Won")).toContainText(`${won.hidden_count} older not shown`);
  await expect(column(page, "Won")).toContainText("last 90 days");

  await page.getByRole("switch", { name: "Show all closed" }).click();
  await expect(page).toHaveURL(/closed=all/);
  await expect.poll(async () => (await columnOrder(page, "Won")).length).toBe(won.deals.length + won.hidden_count);
  await expect(column(page, "Won")).toContainText("all time");
  await expect(column(page, "Won")).not.toContainText("older not shown");
});
