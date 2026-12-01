// E7: deleting a contact keeps their deals with no main contact and deletes their activities (R15).
import { test, expect } from "./fixtures";
import { api, apiUrl, reseed } from "./helpers/app";
import { chooseMenuItem, confirmDelete, openRowMenu, rowWith, search } from "./helpers/ui";

test.beforeAll(() => reseed());

type Deal = { id: number; main_contact_id: number | null; main_contact_name: string | null };
type Activity = { id: number; contact_id: number | null };

test("E7: delete a contact; deals remain without them, their activities are gone", async ({ page }) => {
  // A contact who leads a deal and has activities of their own.
  const deals = await api<{ items: Deal[] }>("/api/deals?page_size=100");
  let chosen: { id: number; name: string; deals: number[]; activities: number[] } | null = null;
  for (const deal of deals.items) {
    if (!deal.main_contact_id) continue;
    const timeline = await api<Activity[]>(`/api/contacts/${deal.main_contact_id}/timeline`);
    const own = timeline.filter((entry) => entry.contact_id === deal.main_contact_id).map((entry) => entry.id);
    if (own.length > 0) {
      const led = deals.items.filter((item) => item.main_contact_id === deal.main_contact_id).map((item) => item.id);
      chosen = { id: deal.main_contact_id, name: deal.main_contact_name!, deals: led, activities: own };
      break;
    }
  }
  expect(chosen).not.toBeNull();
  const contact = chosen!;

  await page.goto("/contacts");
  await search(page, "Search contacts", contact.name);
  await openRowMenu(page, contact.name);
  await chooseMenuItem(page, "Delete");
  await confirmDelete(page, /where this is the main contact will be kept, with no main contact/);
  await expect(rowWith(page, "Contacts", contact.name)).toHaveCount(0);

  for (const dealId of contact.deals) {
    expect((await api<Deal>(`/api/deals/${dealId}`)).main_contact_id).toBeNull();
  }
  for (const activityId of contact.activities) {
    const response = await fetch(`${apiUrl}/api/activities/${activityId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: true }),
    });
    expect(response.status).toBe(404);
  }
});
