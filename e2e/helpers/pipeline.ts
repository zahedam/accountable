// Driving the pipeline board: pointer drags in small steps, keyboard moves, and reading card order.
import { expect, type Locator, type Page } from "@playwright/test";

export function column(page: Page, stage: string): Locator {
  return page.getByTestId(`column-${stage}`);
}

export function card(page: Page, name: string): Locator {
  return page.getByTestId("deal-card").filter({ has: page.locator(".deal-name", { hasText: new RegExp(`^${escape(name)}$`) }) });
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function columnOrder(page: Page, stage: string): Promise<string[]> {
  return column(page, stage).locator('[data-testid="deal-card"] .deal-name').allInnerTexts();
}

export async function waitForBoard(page: Page): Promise<void> {
  await expect(page.getByTestId("board")).toBeVisible();
  await expect(page.getByTestId("deal-card").first()).toBeVisible();
}

/**
 * Drags `source` so that it lands just above `target` (a card), or at the end of `target` (a column).
 * Grabbing the card near its top edge means the card's top follows the pointer closely.
 */
export async function dragCard(page: Page, source: Locator, target: Locator, where: "above" | "end"): Promise<void> {
  await source.scrollIntoViewIfNeeded();
  const from = (await source.boundingBox())!;
  await page.mouse.move(from.x + 24, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + 24, from.y + 30, { steps: 6 });
  await target.scrollIntoViewIfNeeded();
  const to = (await target.boundingBox())!;
  const y = where === "above" ? to.y + 4 : to.y + to.height - 60;
  await page.mouse.move(to.x + 24, y, { steps: 25 });
  await page.waitForTimeout(150);
  await page.mouse.move(to.x + 26, y + 1, { steps: 3 });
  await page.waitForTimeout(150);
  const saved = page.waitForResponse((response) => response.url().includes("/api/pipeline/move"));
  await page.mouse.up();
  await saved;
}

export async function moveWithKeyboard(page: Page, source: Locator, keys: string[]): Promise<void> {
  await source.focus();
  await page.keyboard.press("Space");
  await page.waitForTimeout(150);
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.waitForTimeout(150);
  }
  const saved = page.waitForResponse((response) => response.url().includes("/api/pipeline/move"));
  await page.keyboard.press("Space");
  await saved;
}

export async function moneyIn(locator: Locator): Promise<number> {
  return Number((await locator.innerText()).replace(/[^0-9]/g, ""));
}
