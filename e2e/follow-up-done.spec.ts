// E17: marking a follow-up done on the dashboard removes it there and shows it done on the timeline (criterion 5, R42).
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";

test.beforeAll(() => reseed());

type Dashboard = { follow_ups: { overdue: { id: number; description: string; contact_id: number | null; deal_id: number | null }[] } };

test("E17: Mark done on the dashboard", async ({ page }) => {
  const dashboard = await api<Dashboard>("/api/dashboard");
  const item = dashboard.follow_ups.overdue[0];

  await page.goto("/");
  const followUps = page.getByRole("region", { name: "Follow-ups" });
  const checkbox = followUps.getByRole("checkbox", { name: `Mark done: ${item.description}` }).first();
  await expect(checkbox).toBeVisible();
  const before = await followUps.getByRole("checkbox", { name: `Mark done: ${item.description}` }).count();
  await checkbox.click();
  await expect(followUps.getByRole("checkbox", { name: `Mark done: ${item.description}` })).toHaveCount(before - 1);

  await page.goto(item.deal_id ? `/deals/${item.deal_id}` : `/contacts/${item.contact_id}`);
  const done = page.getByRole("region", { name: "Timeline" }).getByRole("checkbox", { name: `Mark done: ${item.description}` });
  await expect(done.first()).toBeChecked();
});
