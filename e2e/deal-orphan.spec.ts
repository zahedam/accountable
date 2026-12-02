// E22: after its organization is deleted, editing a deal requires choosing an organization (R15).
import { test, expect } from "./fixtures";
import { api, apiUrl, reseed } from "./helpers/app";
import { drawer, pick, save } from "./helpers/ui";

test.beforeAll(() => reseed());

test("E22: an orphaned deal must get an organization before it saves", async ({ page }) => {
  const listing = await api<{ items: { id: number; organization_id: number; name: string }[] }>("/api/deals?stage=New");
  const deal = listing.items[0];
  await fetch(`${apiUrl}/api/organizations/${deal.organization_id}`, { method: "DELETE" });

  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByText("No organization")).toBeVisible();
  await page.getByRole("button", { name: "Edit" }).click();
  await expect(drawer(page).getByText("This deal's organization was deleted. Choose one to save.")).toBeVisible();
  await drawer(page).getByRole("button", { name: "Save" }).click();
  await expect(drawer(page).getByText("Choose an organization", { exact: true })).toBeVisible();

  await pick(page, "Organization", "Beacon Capital");
  await save(page);
  await expect(page.getByRole("region", { name: "Details" }).getByRole("link", { name: "Beacon Capital" })).toBeVisible();
});
