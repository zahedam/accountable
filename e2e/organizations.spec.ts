// E2: add, find, sort and edit an organization; the changes survive a reload and a restart (criterion 2, R4).
import { test, expect } from "./fixtures";
import { reseed, restartBackend } from "./helpers/app";
import { drawer, firstColumnTexts, openRowMenu, chooseMenuItem, rowWith, save, search, sortBy } from "./helpers/ui";

test.beforeAll(() => reseed());

test("E2: organizations can be added, found, sorted and edited, and the changes last", async ({ page }) => {
  await page.goto("/organizations");
  await expect(page.getByRole("heading", { name: "Organizations" })).toBeVisible();
  await expect(page.getByTestId("page-summary")).toHaveText("1-25 of 40");

  await page.getByRole("button", { name: "Add organization" }).first().click();
  await drawer(page).getByLabel("Name").fill("Zephyr Analytics");
  await drawer(page).getByLabel("Website").fill("zephyr.io");
  await drawer(page).getByLabel("Industry").fill("Software");
  await save(page);
  await expect(page.getByText("Zephyr Analytics added")).toBeVisible();

  await search(page, "Search organizations", "zephyr");
  await expect(rowWith(page, "Organizations", "Zephyr Analytics")).toHaveCount(1);
  await expect(page.getByTestId("page-summary")).toHaveText("1-1 of 1");

  await search(page, "Search organizations", "");
  await sortBy(page, "Organizations", "Name");
  await expect(page).toHaveURL(/sort=name&order=desc|order=desc/);
  await expect.poll(async () => (await firstColumnTexts(page, "Organizations"))[0]).toBe("Zephyr Analytics");
  const names = await firstColumnTexts(page, "Organizations");
  expect([...names].sort((a, b) => b.localeCompare(a))).toEqual(names);

  await openRowMenu(page, "Zephyr Analytics");
  await chooseMenuItem(page, "Edit");
  await expect(drawer(page).getByLabel("Name")).toHaveValue("Zephyr Analytics");
  await drawer(page).getByLabel("Industry").fill("Finance");
  await save(page);
  await expect(rowWith(page, "Organizations", "Zephyr Analytics")).toContainText("Finance");

  await page.reload();
  await expect(rowWith(page, "Organizations", "Zephyr Analytics")).toContainText("Finance");

  await restartBackend();
  await page.reload();
  await expect(rowWith(page, "Organizations", "Zephyr Analytics")).toContainText("Finance");
  await expect(rowWith(page, "Organizations", "Zephyr Analytics")).toContainText("zephyr.io");
});
