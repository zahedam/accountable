// E18: notes, calls and emails can be edited and deleted; stage changes offer neither (concern 7).
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";
import { drawer, save } from "./helpers/ui";

test.beforeAll(() => reseed());

test("E18: edit and delete an activity; stage changes are locked", async ({ page }) => {
  const listing = await api<{ items: { id: number }[] }>("/api/deals?stage=Negotiation");
  const dealId = listing.items[0].id;

  await page.goto(`/deals/${dealId}`);
  const timeline = page.getByRole("region", { name: "Timeline" });
  const stageEntry = timeline.getByTestId("timeline-entry").filter({ hasText: "Moved from" }).first();
  await expect(stageEntry).toBeVisible();
  await expect(stageEntry.getByRole("button")).toHaveCount(0);

  await page.getByRole("button", { name: "Log activity" }).click();
  await drawer(page).getByLabel("Description").fill("First draft of the note");
  await save(page);
  await timeline.getByRole("button", { name: "Edit activity: First draft of the note" }).click();
  await drawer(page).getByLabel("Description").fill("Final version of the note");
  await save(page);
  await expect(timeline.getByText("Final version of the note")).toBeVisible();
  await expect(timeline.getByText("First draft of the note")).toHaveCount(0);

  await timeline.getByRole("button", { name: "Delete activity: Final version of the note" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(timeline.getByText("Final version of the note")).toHaveCount(0);
});
