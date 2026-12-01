// E21: after winning a deal and adding a follow-up elsewhere, opening the dashboard shows both (R63, criterion 6).
import { format } from "date-fns";
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";
import { drawer, save } from "./helpers/ui";

test.beforeAll(() => reseed());

type Deal = { id: number; name: string; main_contact_id: number | null };

test("E21: the dashboard reflects a deal won and a new follow-up", async ({ page }) => {
  await page.goto("/");
  const wonBefore = Number(await page.getByTestId("stat-deals-won").innerText());

  // Win a deal from its page, then set its close date to today when asked.
  const deal = (await api<{ items: Deal[] }>("/api/deals?stage=Proposal&sort=close_date&order=desc")).items[0];
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("navigation", { name: "Stage" }).getByRole("button", { name: "Won" }).click();
  const prompt = page.getByRole("status").filter({ hasText: "Set it to today?" });
  await prompt.getByRole("button", { name: "Set to today" }).click();
  await expect(page.getByText("Close date set to today")).toBeVisible();

  // Add a follow-up due today on the same deal.
  await page.getByRole("button", { name: "Log activity" }).click();
  await drawer(page).getByLabel("Description").fill("Send the welcome pack");
  await drawer(page).getByLabel("Follow-up date").fill(format(new Date(), "yyyy-MM-dd"));
  await save(page);

  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByTestId("stat-deals-won")).toHaveText(String(wonBefore + 1));
  const dueToday = page.getByRole("region", { name: "Follow-ups" }).getByRole("group", { name: "Due today" });
  await expect(dueToday.getByText("Send the welcome pack")).toBeVisible();
  await expect(page.getByTestId("recent-activity").first()).toContainText("Send the welcome pack");
});
