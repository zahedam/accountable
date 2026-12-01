// E15: an activity logged on a deal shows on the deal and its main contact, newest first, and on the dashboard (criterion 5).
import { addDays, format } from "date-fns";
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";
import { drawer, save } from "./helpers/ui";

test.beforeAll(() => reseed());

test("E15: a call with a follow-up on a deal appears on both timelines and the dashboard", async ({ page }) => {
  const listing = await api<{ items: { id: number; name: string; main_contact_id: number | null; main_contact_name: string }[] }>(
    "/api/deals?stage=Proposal",
  );
  const deal = listing.items.find((item) => item.main_contact_id)!;
  const followUp = format(addDays(new Date(), 3), "yyyy-MM-dd");

  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Log activity" }).click();
  await drawer(page).getByLabel("Type").selectOption("call");
  await drawer(page).getByLabel("Description").fill("Agreed next steps with the buyer");
  await drawer(page).getByLabel("Follow-up date").fill(followUp);
  await save(page);

  const dealTimeline = page.getByRole("region", { name: "Timeline" });
  await expect(dealTimeline.getByTestId("timeline-entry").first()).toContainText("Agreed next steps with the buyer");
  await expect(dealTimeline.getByTestId("timeline-entry").first()).toContainText(`Follow up ${format(addDays(new Date(), 3), "d MMM")}`);

  await page.goto(`/contacts/${deal.main_contact_id}`);
  const first = page.getByRole("region", { name: "Timeline" }).getByTestId("timeline-entry").first();
  await expect(first).toContainText("Agreed next steps with the buyer");
  await expect(first.getByRole("link", { name: deal.name })).toBeVisible();

  await page.goto("/");
  const followUps = page.getByRole("region", { name: "Follow-ups" });
  await expect(followUps.getByText("Agreed next steps with the buyer")).toBeVisible();
});
