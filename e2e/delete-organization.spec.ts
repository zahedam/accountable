// E6: deleting an organization asks first with counts, and keeps its contacts and deals (criterion 2, R15).
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";
import { chooseMenuItem, confirmDelete, openRowMenu, rowWith, search } from "./helpers/ui";

test.beforeAll(() => reseed());

type OrganizationDetail = { id: number; name: string; contacts: { id: number }[]; deals: { id: number }[] };

test("E6: delete an organization; its contacts and deals stay with no organization", async ({ page }) => {
  const listing = await api<{ items: { id: number }[] }>("/api/organizations?sort=contact_count&order=desc");
  const organization = await api<OrganizationDetail>(`/api/organizations/${listing.items[0].id}`);
  expect(organization.contacts.length).toBeGreaterThan(0);
  expect(organization.deals.length).toBeGreaterThan(0);

  await page.goto("/organizations");
  await search(page, "Search organizations", organization.name);
  await openRowMenu(page, organization.name);
  await chooseMenuItem(page, "Delete");
  const contactWord = organization.contacts.length === 1 ? "contact" : "contacts";
  const dealWord = organization.deals.length === 1 ? "deal" : "deals";
  await confirmDelete(
    page,
    `Its ${organization.contacts.length} ${contactWord} and ${organization.deals.length} ${dealWord} will be kept, with no organization.`,
  );
  await expect(rowWith(page, "Organizations", organization.name)).toHaveCount(0);

  for (const contact of organization.contacts) {
    expect((await api<{ organization_id: number | null }>(`/api/contacts/${contact.id}`)).organization_id).toBeNull();
  }
  for (const deal of organization.deals) {
    expect((await api<{ organization_id: number | null }>(`/api/deals/${deal.id}`)).organization_id).toBeNull();
  }
});
