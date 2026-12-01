// F10: a deal whose organization was deleted can't be saved until one is chosen;
// the main contact picker lists the organization's contacts first (R15, Records).
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Deal } from "../api/types";
import { mockApi, renderWithProviders } from "../test/renderWithProviders";
import { DealForm } from "./DealForm";

const orphanDeal: Deal = {
  id: 9,
  name: "Orphan renewal",
  organization_id: null,
  organization_name: null,
  main_contact_id: null,
  main_contact_name: null,
  stage: "Proposal",
  value_cents: 1_000_000,
  probability: 50,
  expected_revenue_cents: 500_000,
  close_date: "2026-12-20",
  position: 1,
  is_late: false,
  created_at: "",
  updated_at: "",
};

test("an orphaned deal needs an organization before it saves", async () => {
  const calls = mockApi({
    "GET /api/organizations-options": () => [{ id: 4, name: "Acme Ltd" }],
    "GET /api/contacts-options": (url) =>
      url.searchParams.get("organization_id") === "4"
        ? [
            { id: 20, name: "Ann At Acme", organization_id: 4, organization_name: "Acme Ltd", at_organization: true },
            { id: 21, name: "Bob Elsewhere", organization_id: 5, organization_name: "Other Co", at_organization: false },
          ]
        : [],
    "PATCH /api/deals/9": () => ({ ...orphanDeal, organization_id: 4, organization_name: "Acme Ltd" }),
  });
  renderWithProviders(<DealForm open deal={orphanDeal} onClose={() => {}} />);
  expect(screen.getByText("This deal's organization was deleted. Choose one to save.")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Choose an organization")).toBeInTheDocument();
  expect(calls.some((call) => call.method === "PATCH")).toBe(false);

  await userEvent.click(screen.getByRole("combobox", { name: "Organization" }));
  await userEvent.click(await screen.findByRole("option", { name: "Acme Ltd" }));

  await userEvent.click(screen.getByRole("combobox", { name: "Main contact" }));
  const options = within(await screen.findByRole("listbox")).getAllByRole("option");
  expect(options.map((option) => option.textContent)).toEqual(["Ann At AcmeAcme Ltd", "Bob ElsewhereOther Co"]);
  await userEvent.click(options[0]);

  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(calls.some((call) => call.method === "PATCH")).toBe(true));
  expect(calls.find((call) => call.method === "PATCH")?.body).toMatchObject({
    organization_id: 4,
    main_contact_id: 20,
    value_cents: 1_000_000,
  });
});

test("changing the stage shows the new usual probability", async () => {
  mockApi({ "GET /api/organizations-options": () => [], "GET /api/contacts-options": () => [] });
  renderWithProviders(<DealForm open deal={{ ...orphanDeal, organization_id: 4, organization_name: "Acme Ltd", probability: 35 }} onClose={() => {}} />);
  expect(screen.getByLabelText("Probability (%)")).toHaveValue("35");
  await userEvent.selectOptions(screen.getByLabelText("Stage"), "Negotiation");
  expect(screen.getByLabelText("Probability (%)")).toHaveValue("75");
  expect(screen.getByText("Changing the stage sets it to 75%.")).toBeInTheDocument();
});
