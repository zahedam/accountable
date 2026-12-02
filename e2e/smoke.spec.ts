// E0: the app opens with no console errors (Phase 1 smoke test, kept as a quick first check).
import { test, expect } from "./fixtures";
import { reseed } from "./helpers/app";

test.beforeAll(() => reseed());

test("E0: the app opens with no console errors", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Here's how sales are going/ })).toBeVisible();
});
