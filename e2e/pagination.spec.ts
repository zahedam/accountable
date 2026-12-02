// E5: paging works, search covers every page, and the table state lives in the URL (R21, R25).
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";
import { bodyRows, firstColumnTexts, search } from "./helpers/ui";

test.beforeAll(() => reseed());

type ContactRow = { name: string };

test("E5: pages, page size, search across pages, and URL state", async ({ page }) => {
  await page.goto("/contacts");
  const firstPage = await firstColumnTexts(page, "Contacts");
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByTestId("page-summary")).toHaveText("26-50 of 150");
  await expect(page).toHaveURL(/page=2/);
  const secondPage = await firstColumnTexts(page, "Contacts");
  expect(secondPage.filter((name) => firstPage.includes(name))).toEqual([]);

  // A contact that is only on the last page is found by searching.
  const lastPage = await api<{ items: ContactRow[] }>("/api/contacts?sort=name&page=6");
  const target = lastPage.items[lastPage.items.length - 1].name;
  expect(firstPage).not.toContain(target);
  await search(page, "Search contacts", target);
  await expect(bodyRows(page, "Contacts").first()).toContainText(target);
  await expect(page).not.toHaveURL(/page=2/);

  // Refresh keeps the search; back returns to page 2.
  await page.reload();
  await expect(page.getByRole("searchbox", { name: "Search contacts" })).toHaveValue(target);
  await expect(bodyRows(page, "Contacts").first()).toContainText(target);
  await page.goBack();
  await expect(page.getByTestId("page-summary")).toHaveText("26-50 of 150");
  await expect(page.getByRole("searchbox", { name: "Search contacts" })).toHaveValue("");

  await page.getByLabel("Rows per page").selectOption("50");
  await expect(page.getByTestId("page-summary")).toHaveText("1-50 of 150");
  await expect(bodyRows(page, "Contacts")).toHaveCount(50);
});
