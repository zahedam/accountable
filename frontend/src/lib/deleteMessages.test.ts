// F5: the delete confirmation wording and counts (R15).
import { contactDeleteMessage, dealDeleteMessage, organizationDeleteMessage } from "./deleteMessages";

test("organization", () => {
  expect(organizationDeleteMessage({ name: "Acme Ltd", contact_count: 4, deal_count: 2 })).toEqual({
    title: "Delete Acme Ltd?",
    body: "Its 4 contacts and 2 deals will be kept, with no organization.",
  });
  expect(organizationDeleteMessage({ name: "Acme Ltd", contact_count: 1, deal_count: 0 }).body).toBe(
    "Its 1 contact will be kept, with no organization.",
  );
  expect(organizationDeleteMessage({ name: "Acme Ltd", contact_count: 0, deal_count: 0 }).body).toBe(
    "It has no contacts or deals.",
  );
});

test("contact", () => {
  expect(contactDeleteMessage({ name: "Jane Smith", deal_count: 3, activity_count: 7 })).toEqual({
    title: "Delete Jane Smith?",
    body:
      "The 3 deals where this is the main contact will be kept, with no main contact. " +
      "The 7 activities logged on this contact will be deleted.",
  });
  expect(contactDeleteMessage({ name: "Jane Smith", deal_count: 1, activity_count: 1 }).body).toBe(
    "The deal where this is the main contact will be kept, with no main contact. " +
      "The activity logged on this contact will be deleted.",
  );
  expect(contactDeleteMessage({ name: "Jane Smith", deal_count: 0, activity_count: 0 }).body).toBe(
    "Nothing else is linked to this contact.",
  );
});

test("deal", () => {
  expect(dealDeleteMessage({ name: "Acme renewal", activity_count: 5 })).toEqual({
    title: "Delete Acme renewal?",
    body: "Its 5 activities will be deleted.",
  });
  expect(dealDeleteMessage({ name: "Acme renewal", activity_count: 1 }).body).toBe("Its activity will be deleted.");
  expect(dealDeleteMessage({ name: "Acme renewal", activity_count: 0 }).body).toBe("It has no activities.");
});
