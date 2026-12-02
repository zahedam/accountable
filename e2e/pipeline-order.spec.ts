// E11: a card dropped in the middle of its own column, or of another column, stays exactly there after a reload (criterion 4).
import { test, expect } from "./fixtures";
import { reseed } from "./helpers/app";
import { card, columnCount, columnOrder, dragCard, waitForBoard } from "./helpers/pipeline";

test.beforeEach(() => reseed());

test("E11: dropping in the middle of the same column", async ({ page }) => {
  await page.goto("/pipeline");
  await waitForBoard(page);
  const before = await columnOrder(page, "Qualified");
  const moving = before[0];
  const target = before[2]; // the column shows its first 4 cards

  await dragCard(page, card(page, moving), card(page, target), "above");
  const after = await columnOrder(page, "Qualified");
  expect(after.length).toBe(before.length);
  const index = after.indexOf(moving);
  expect(index).toBeGreaterThan(0);
  expect(index).toBeLessThan(after.length - 1);
  // Dragged down onto a card, the moving card takes that card's place and the card shifts up, as shown while dragging.
  expect(after[index - 1]).toBe(target);

  await page.reload();
  await waitForBoard(page);
  expect(await columnOrder(page, "Qualified")).toEqual(after);
});

test("E11: dropping in the middle of another column", async ({ page }) => {
  await page.goto("/pipeline");
  await waitForBoard(page);
  const moving = (await columnOrder(page, "New"))[0];
  const proposal = await columnOrder(page, "Proposal");
  const proposalCount = await columnCount(page, "Proposal");
  const target = proposal[2];

  await dragCard(page, card(page, moving), card(page, target), "above");
  const after = await columnOrder(page, "Proposal");
  // The column shows its first 4 cards: the two above the drop, the moved card, then the target.
  expect(after).toEqual([...proposal.slice(0, 2), moving, proposal[2]]);
  await expect(card(page, moving)).toContainText("50%");

  await page.reload();
  await waitForBoard(page);
  expect(await columnOrder(page, "Proposal")).toEqual(after);
  expect(await columnOrder(page, "New")).not.toContain(moving);
  expect(await columnCount(page, "Proposal")).toBe(proposalCount + 1);
});
