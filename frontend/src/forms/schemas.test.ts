// F4: form rules (R26).
import { activitySchema, contactSchema, dealSchema, organizationSchema } from "./schemas";

function errorsOf(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  return Object.fromEntries((result.error?.issues ?? []).map((issue) => [String(issue.path[0]), issue.message]));
}

const validDeal = {
  name: "Acme renewal",
  organization_id: 4,
  main_contact_id: null,
  stage: "New" as const,
  value: "12500",
  probability: "10",
  close_date: "2026-12-20",
};

test("deal needs a name, organization, value of 0 or more, probability 0-100 and close date", () => {
  expect(dealSchema.safeParse(validDeal).success).toBe(true);
  expect(dealSchema.safeParse({ ...validDeal, value: "0" }).success).toBe(true);
  expect(errorsOf(dealSchema.safeParse({ ...validDeal, name: "  " }))).toEqual({ name: "Enter a deal name" });
  expect(errorsOf(dealSchema.safeParse({ ...validDeal, organization_id: null }))).toEqual({
    organization_id: "Choose an organization",
  });
  expect(errorsOf(dealSchema.safeParse({ ...validDeal, value: "-1" })).value).toMatch(/\$0 or more/);
  expect(errorsOf(dealSchema.safeParse({ ...validDeal, probability: "101" })).probability).toBe(
    "Enter a probability from 0 to 100",
  );
  expect(errorsOf(dealSchema.safeParse({ ...validDeal, probability: "5.5" })).probability).toBeDefined();
  expect(errorsOf(dealSchema.safeParse({ ...validDeal, close_date: "" }))).toEqual({ close_date: "Enter a close date" });
});

test("contact email is checked only if given", () => {
  const contact = {
    first_name: "Jane",
    last_name: "",
    email: "",
    phone: "",
    job_title: "",
    organization_id: null,
    status: "lead" as const,
  };
  expect(contactSchema.safeParse(contact).success).toBe(true);
  expect(contactSchema.safeParse({ ...contact, email: "jane@acme.com" }).success).toBe(true);
  expect(errorsOf(contactSchema.safeParse({ ...contact, email: "jane" })).email).toMatch(/email address/);
  expect(errorsOf(contactSchema.safeParse({ ...contact, first_name: "" }))).toEqual({ first_name: "Enter a first name" });
});

test("organization needs a name; activity needs type and description", () => {
  expect(errorsOf(organizationSchema.safeParse({ name: "", website: "", industry: "", notes: "" }))).toEqual({
    name: "Enter an organization name",
  });
  expect(
    errorsOf(activitySchema.safeParse({ type: "call", description: " ", occurred_at: "2026-11-18T10:00", follow_up_date: "" })),
  ).toEqual({ description: "Enter a description" });
  expect(
    activitySchema.safeParse({ type: "stage_change", description: "x", occurred_at: "2026-11-18T10:00", follow_up_date: "" })
      .success,
  ).toBe(false);
});
