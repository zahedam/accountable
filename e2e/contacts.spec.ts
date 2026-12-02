// E3: contacts can be added (including a lead with no organization), found, sorted, edited and filtered (criteria 2, 3).
import { test, expect } from "./fixtures";
import { reseed, restartBackend } from "./helpers/app";
import { bodyRows, chooseMenuItem, columnTexts, drawer, firstColumnTexts, openRowMenu, pick, rowWith, save, search, sortBy } from "./helpers/ui";

test.beforeAll(() => reseed());

test("E3: contacts can be added, found, sorted, edited and filtered by status", async ({ page }) => {
  await page.goto("/contacts");
  await expect(page.getByTestId("page-summary")).toHaveText("1-25 of 150");

  // A fresh lead with no organization.
  await page.getByRole("button", { name: "Add contact" }).first().click();
  await drawer(page).getByLabel("First name").fill("Quentin");
  await drawer(page).getByLabel("Last name").fill("Zorro");
  await drawer(page).getByLabel("Email").fill("quentin@example.com");
  await save(page);

  // A contact at an organization.
  await page.getByRole("button", { name: "Add contact" }).first().click();
  await drawer(page).getByLabel("First name").fill("Wilma");
  await drawer(page).getByLabel("Last name").fill("Zorro");
  await pick(page, "Organization", "Ledgerwise");
  await drawer(page).getByLabel("Status").selectOption("qualified");
  await save(page);

  await search(page, "Search contacts", "zorro");
  await expect(bodyRows(page, "Contacts")).toHaveCount(2);
  await expect(rowWith(page, "Contacts", "Quentin Zorro")).toContainText("None");
  await expect(rowWith(page, "Contacts", "Quentin Zorro")).toContainText("Lead");
  await expect(rowWith(page, "Contacts", "Wilma Zorro")).toContainText("Ledgerwise");

  await sortBy(page, "Contacts", "Name");
  await expect.poll(() => firstColumnTexts(page, "Contacts")).toEqual(["Wilma Zorro", "Quentin Zorro"]);

  await openRowMenu(page, "Quentin Zorro");
  await chooseMenuItem(page, "Edit");
  await drawer(page).getByLabel("Job title").fill("Founder");
  await drawer(page).getByLabel("Status").selectOption("customer");
  await save(page);
  await expect(rowWith(page, "Contacts", "Quentin Zorro")).toContainText("Customer");

  await restartBackend();
  await page.reload();
  await expect(rowWith(page, "Contacts", "Quentin Zorro")).toContainText("Founder");

  // Status filter with counts.
  await search(page, "Search contacts", "");
  const filters = page.getByRole("group", { name: "Filter by status" });
  await expect(filters.getByRole("button", { name: /All/ })).toContainText("152");
  await filters.getByRole("button", { name: /Customer/ }).click();
  await expect(page).toHaveURL(/status=customer/);
  await expect.poll(async () => [...new Set(await columnTexts(page, "Contacts", 6))]).toEqual(["Customer"]);
  await filters.getByRole("button", { name: /Lead/ }).click();
  await expect.poll(async () => [...new Set(await columnTexts(page, "Contacts", 6))]).toEqual(["Lead"]);
});
