// E14: a probability set by hand is kept until the stage changes (R11).
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";
import { drawer, save } from "./helpers/ui";

test.beforeAll(() => reseed());

test("E14: a hand-set probability survives a reload and resets on a stage change", async ({ page }) => {
  const listing = await api<{ items: { id: number; name: string }[] }>("/api/deals?stage=Qualified");
  const deal = listing.items[0];

  await page.goto(`/deals/${deal.id}`);
  const details = page.getByRole("region", { name: "Details" });
  await expect(details).toContainText("25%");

  await page.getByRole("button", { name: "Edit" }).click();
  await drawer(page).getByLabel("Probability (%)").fill("40");
  await save(page);
  await expect(details).toContainText("40%");

  await page.reload();
  await expect(details).toContainText("40%");
  await page.getByRole("button", { name: "Edit" }).click();
  await drawer(page).getByLabel("Value (USD)").fill("31000");
  await save(page);
  await expect(details).toContainText("$31,000");
  await expect(details).toContainText("40%");

  await page.getByRole("navigation", { name: "Stage" }).getByRole("button", { name: "Proposal" }).click();
  await expect(details).toContainText("50%");
  expect((await api<{ probability: number }>(`/api/deals/${deal.id}`)).probability).toBe(50);
});
