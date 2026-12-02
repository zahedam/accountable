// Small helpers for driving the app the way a person would.
import { expect, type Locator, type Page } from "@playwright/test";

export function table(page: Page, label: string): Locator {
  return page.getByRole("table", { name: label });
}

export function bodyRows(page: Page, label: string): Locator {
  return table(page, label).locator("tbody tr");
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The row whose first cell is exactly `name` (a Late badge after the name is allowed). */
export function rowWith(page: Page, label: string, name: string): Locator {
  const firstCell = new RegExp(`^${escapeRegExp(name)}\\s*(Late)?$`);
  return bodyRows(page, label).filter({ has: page.locator("td:first-child", { hasText: firstCell }) });
}

/** The texts in one column of the table, once they stop changing. */
export async function columnTexts(page: Page, label: string, columnNumber: number): Promise<string[]> {
  return bodyRows(page, label).locator(`td:nth-child(${columnNumber})`).allInnerTexts();
}

export async function search(page: Page, placeholder: string, text: string): Promise<void> {
  const box = page.getByRole("searchbox", { name: placeholder });
  await box.fill(text);
  // The table searches 250 ms after typing stops; wait for the URL to show it.
  if (text) {
    await expect(page).toHaveURL(new RegExp(`[?&]q=${encodeURIComponent(text).replace(/%20/g, "(\\+|%20)")}`));
  }
}

export async function sortBy(page: Page, tableLabel: string, heading: string): Promise<void> {
  await table(page, tableLabel).getByRole("button", { name: heading, exact: false }).click();
}

export function drawer(page: Page): Locator {
  return page.getByRole("dialog");
}

export async function save(page: Page): Promise<void> {
  await drawer(page).getByRole("button", { name: "Save" }).click();
  await expect(drawer(page)).toBeHidden();
}

/** Picks an option in a searchable picker (organization or contact). */
export async function pick(page: Page, fieldLabel: string, text: string): Promise<void> {
  const input = drawer(page).getByRole("combobox", { name: fieldLabel });
  await input.click();
  await input.fill(text);
  await page.getByRole("option", { name: new RegExp(text) }).first().click();
  await expect(input).toHaveValue(new RegExp(text));
}

export async function openRowMenu(page: Page, recordName: string): Promise<void> {
  await page.getByRole("button", { name: `Actions for ${recordName}`, exact: true }).click();
}

export async function chooseMenuItem(page: Page, item: "Edit" | "Delete"): Promise<void> {
  await page.getByRole("menuitem", { name: item }).click();
}

export async function confirmDelete(page: Page, expectedText: string | RegExp): Promise<void> {
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText(expectedText);
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(dialog).toBeHidden();
}

export async function firstColumnTexts(page: Page, label: string): Promise<string[]> {
  return bodyRows(page, label).locator("td:first-child").allInnerTexts();
}
