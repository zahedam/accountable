// E19: after changes, the seed command brings back the sample data (criterion 2, R3), with the app running.
import { test, expect } from "./fixtures";
import { reseed } from "./helpers/app";
import { drawer, save } from "./helpers/ui";

test.beforeAll(() => reseed());

test("E19: reset brings back the sample data", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).first().click();
  await drawer(page).getByLabel("Name").fill("Temporary Holdings");
  await save(page);
  await expect(page.getByTestId("page-summary")).toHaveText("1-25 of 41");

  reseed();
  await page.reload();
  await expect(page.getByTestId("page-summary")).toHaveText("1-25 of 40");
  await expect(page.getByText("Temporary Holdings")).toHaveCount(0);
});
