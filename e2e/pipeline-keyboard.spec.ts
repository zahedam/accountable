// E20: a card can be moved to another column with the keyboard (R55).
import { test, expect } from "./fixtures";
import { reseed } from "./helpers/app";
import { card, columnOrder, moveWithKeyboard, waitForBoard } from "./helpers/pipeline";

test.beforeAll(() => reseed());

test("E20: keyboard move to the next column", async ({ page }) => {
  await page.goto("/pipeline");
  await waitForBoard(page);
  const moving = (await columnOrder(page, "New"))[0];
  await moveWithKeyboard(page, card(page, moving), ["ArrowRight"]);
  expect(await columnOrder(page, "Qualified")).toContain(moving);
  await expect(card(page, moving)).toContainText("25%");
  await page.reload();
  await waitForBoard(page);
  expect(await columnOrder(page, "Qualified")).toContain(moving);
});
