// E13: "Add deal" in a column starts the deal at that stage and probability, at the top of the column (criterion 4, R54).
import { test, expect } from "./fixtures";
import { reseed } from "./helpers/app";
import { drawer, pick, save } from "./helpers/ui";
import { column, columnOrder, waitForBoard } from "./helpers/pipeline";

test.beforeAll(() => reseed());

test("E13: add a deal straight into the Negotiation column", async ({ page }) => {
  await page.goto("/pipeline");
  await waitForBoard(page);
  const count = (await columnOrder(page, "Negotiation")).length;

  await page.getByRole("button", { name: "Add deal to Negotiation" }).click();
  await expect(drawer(page).getByLabel("Stage")).toHaveValue("Negotiation");
  await expect(drawer(page).getByLabel("Probability (%)")).toHaveValue("75");
  await drawer(page).getByLabel("Deal name").fill("Board-added expansion");
  await pick(page, "Organization", "Vela Analytics");
  await drawer(page).getByLabel("Value (USD)").fill("20000");
  await drawer(page).getByLabel("Close date").fill("2027-02-15");
  await save(page);

  await expect.poll(() => columnOrder(page, "Negotiation")).toHaveLength(count + 1);
  expect((await columnOrder(page, "Negotiation"))[0]).toBe("Board-added expansion");
  const newCard = column(page, "Negotiation").getByTestId("deal-card").first();
  await expect(newCard).toContainText("75%");
  await expect(newCard).toContainText("$20,000");
});
