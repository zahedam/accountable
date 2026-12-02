// E4: deals can be added, found, sorted and edited; a late deal stands out (criteria 2, 4, R13).
import { test, expect } from "./fixtures";
import { api, reseed, restartBackend } from "./helpers/app";
import { chooseMenuItem, columnTexts, drawer, openRowMenu, pick, rowWith, save, search, sortBy } from "./helpers/ui";

test.beforeAll(() => reseed());

type DealRow = { id: number; name: string; is_late: boolean; stage: string };

test("E4: deals can be added, found, sorted and edited, and the changes last", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).first().click();
  await drawer(page).getByLabel("Deal name").fill("Zenith rollout");
  await pick(page, "Organization", "Juniper Bank");
  await drawer(page).getByLabel("Value (USD)").fill("48,000");
  await drawer(page).getByLabel("Close date").fill("2027-03-01");
  await save(page);

  await search(page, "Search deals", "zenith");
  const row = rowWith(page, "Deals", "Zenith rollout");
  await expect(row).toContainText("Juniper Bank");
  await expect(row).toContainText("New");
  await expect(row).toContainText("$48,000");
  await expect(row).toContainText("10%");
  await expect(row).toContainText("$4,800");

  await openRowMenu(page, "Zenith rollout");
  await chooseMenuItem(page, "Edit");
  await drawer(page).getByLabel("Value (USD)").fill("50000");
  await save(page);
  await expect(row).toContainText("$50,000");

  await restartBackend();
  await page.reload();
  await expect(rowWith(page, "Deals", "Zenith rollout")).toContainText("$50,000");

  // Sorting by value, largest first.
  await search(page, "Search deals", "");
  await sortBy(page, "Deals", "Value");
  await expect(page).toHaveURL(/sort=value_cents&order=asc/);
  await sortBy(page, "Deals", "Value");
  // Descending is the Deals table's default order, so it is left out of the URL.
  await expect(page).toHaveURL(/sort=value_cents$/);
  const dollars = async () =>
    (await columnTexts(page, "Deals", 5)).map((text) => Number(text.replace(/[$,]/g, "")));
  await expect.poll(async () => {
    const values = await dollars();
    return values.length > 0 && values.every((value, index) => index === 0 || values[index - 1] >= value);
  }).toBe(true);
});

test("E4: a late deal shows the Late badge in the table and on its page", async ({ page }) => {
  const listing = await api<{ items: DealRow[] }>("/api/deals?stage=open&sort=close_date&order=asc");
  const late = listing.items[0];
  expect(late.is_late).toBe(true);

  await page.goto("/deals?stage=open&sort=close_date&order=asc");
  const row = rowWith(page, "Deals", late.name);
  await expect(row.getByText("Late", { exact: true })).toBeVisible();
  await row.click();
  await expect(page).toHaveURL(new RegExp(`/deals/${late.id}$`));
  await expect(page.getByRole("heading", { name: late.name })).toBeVisible();
  await expect(page.getByText("Late", { exact: true }).first()).toBeVisible();
});
