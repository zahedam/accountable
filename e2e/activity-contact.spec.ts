// E16: an activity logged on a contact shows only on that contact (criterion 5).
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";
import { drawer, save } from "./helpers/ui";

test.beforeAll(() => reseed());

test("E16: an activity on a contact appears only on that contact", async ({ page }) => {
  const deals = await api<{ items: { id: number; main_contact_id: number | null }[] }>("/api/deals?stage=open&page_size=100");
  const deal = deals.items.find((item) => item.main_contact_id)!;

  await page.goto(`/contacts/${deal.main_contact_id}`);
  await page.getByRole("button", { name: "Log activity" }).click();
  await drawer(page).getByLabel("Type").selectOption("email");
  await drawer(page).getByLabel("Description").fill("Sent the onboarding guide");
  await save(page);
  const first = page.getByRole("region", { name: "Timeline" }).getByTestId("timeline-entry").first();
  await expect(first).toContainText("Sent the onboarding guide");
  await expect(first).not.toContainText("On deal");

  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByRole("region", { name: "Timeline" })).toBeVisible();
  await expect(page.getByText("Sent the onboarding guide")).toHaveCount(0);
});
