// E9: each record's page shows the records linked to it; the stage stepper changes the stage (criterion 3, R30-R32).
import { test, expect } from "./fixtures";
import { api, reseed } from "./helpers/app";

test.beforeAll(() => reseed());

type OrganizationDetail = {
  id: number;
  name: string;
  contacts: { id: number; name: string }[];
  deals: { id: number; name: string; main_contact_id: number | null; main_contact_name: string | null; stage: string }[];
  summary: { open_pipeline_cents: number };
};

test("E9: organization, contact and deal pages link to each other", async ({ page }) => {
  const listing = await api<{ items: { id: number }[] }>("/api/organizations?sort=open_deal_count&order=desc");
  const organization = await api<OrganizationDetail>(`/api/organizations/${listing.items[0].id}`);
  const deal = organization.deals.find((item) => item.main_contact_id && item.stage === "New") ?? organization.deals.find((item) => item.main_contact_id)!;

  // Organization page: contacts, deals and summary figures.
  await page.goto(`/organizations/${organization.id}`);
  await expect(page.getByRole("heading", { name: organization.name, level: 1 })).toBeVisible();
  const contactsTable = page.getByRole("table", { name: "Contacts at this organization" });
  for (const contact of organization.contacts) {
    await expect(contactsTable.getByText(contact.name, { exact: true })).toBeVisible();
  }
  const dealsTable = page.getByRole("table", { name: "Deals with this organization" });
  for (const item of organization.deals) {
    await expect(dealsTable.getByText(item.name, { exact: true })).toBeVisible();
  }
  const dollars = `$${(organization.summary.open_pipeline_cents / 100).toLocaleString("en-US")}`;
  await expect(page.getByTestId("open-pipeline")).toHaveText(dollars);

  // Deal page: its organization and main contact.
  await dealsTable.getByText(deal.name, { exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/deals/${deal.id}$`));
  await expect(page.getByRole("heading", { name: deal.name, level: 1 })).toBeVisible();
  const details = page.getByRole("region", { name: "Details" });
  await expect(details.getByRole("link", { name: organization.name })).toBeVisible();
  await expect(details.getByRole("link", { name: deal.main_contact_name! })).toBeVisible();

  // Contact page: their organization and their deals.
  await details.getByRole("link", { name: deal.main_contact_name! }).click();
  await expect(page.getByRole("heading", { name: deal.main_contact_name!, level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Details" }).getByRole("link", { name: organization.name })).toBeVisible();
  await expect(page.getByRole("table", { name: "Deals where this is the main contact" }).getByText(deal.name)).toBeVisible();

  // The stage stepper changes the stage.
  await page.goto(`/deals/${deal.id}`);
  const stepper = page.getByRole("navigation", { name: "Stage" });
  const target = deal.stage === "Proposal" ? "Negotiation" : "Proposal";
  await stepper.getByRole("button", { name: target }).click();
  await expect(stepper.getByRole("button", { name: target })).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText(`Moved from ${deal.stage} to ${target}`);
  await expect(details).toContainText(target === "Proposal" ? "50%" : "75%");
});
