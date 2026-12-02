// E8: deleting a deal deletes its activities (R15).
import { test, expect } from "./fixtures";
import { api, apiUrl, reseed } from "./helpers/app";
import { chooseMenuItem, confirmDelete, openRowMenu, rowWith, search } from "./helpers/ui";

test.beforeAll(() => reseed());

test("E8: delete a deal; its activities are gone", async ({ page }) => {
  const listing = await api<{ items: { id: number; name: string }[] }>("/api/deals?stage=Won");
  const deal = listing.items[0];
  const timeline = await api<{ id: number }[]>(`/api/deals/${deal.id}/timeline`);
  expect(timeline.length).toBeGreaterThan(0);

  await page.goto("/deals");
  await search(page, "Search deals", deal.name);
  await openRowMenu(page, deal.name);
  await chooseMenuItem(page, "Delete");
  const count = timeline.length;
  await confirmDelete(page, count === 1 ? "Its activity will be deleted." : `Its ${count} activities will be deleted.`);
  await expect(rowWith(page, "Deals", deal.name)).toHaveCount(0);

  expect((await fetch(`${apiUrl}/api/deals/${deal.id}`)).status).toBe(404);
  for (const entry of timeline) {
    const response = await fetch(`${apiUrl}/api/activities/${entry.id}`, { method: "DELETE" });
    expect(response.status).toBe(404);
  }
});
