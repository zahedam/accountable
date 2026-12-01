// The wording of the delete confirmation (R15), with the counts of linked records.
import type { DeleteImpact } from "../api/types";
import { pluralize } from "./format";

export type DeleteMessage = { title: string; body: string };

export function organizationDeleteMessage(impact: DeleteImpact["organization"]): DeleteMessage {
  const { contact_count: contacts, deal_count: deals } = impact;
  let body: string;
  if (contacts === 0 && deals === 0) {
    body = "It has no contacts or deals.";
  } else {
    const parts = [
      contacts > 0 ? pluralize(contacts, "contact") : null,
      deals > 0 ? pluralize(deals, "deal") : null,
    ].filter(Boolean);
    body = `Its ${parts.join(" and ")} will be kept, with no organization.`;
  }
  return { title: `Delete ${impact.name}?`, body };
}

export function contactDeleteMessage(impact: DeleteImpact["contact"]): DeleteMessage {
  const sentences: string[] = [];
  if (impact.deal_count === 1) {
    sentences.push("The deal where this is the main contact will be kept, with no main contact.");
  } else if (impact.deal_count > 1) {
    sentences.push(
      `The ${pluralize(impact.deal_count, "deal")} where this is the main contact will be kept, with no main contact.`,
    );
  }
  if (impact.activity_count === 1) {
    sentences.push("The activity logged on this contact will be deleted.");
  } else if (impact.activity_count > 1) {
    sentences.push(`The ${pluralize(impact.activity_count, "activity", "activities")} logged on this contact will be deleted.`);
  }
  if (sentences.length === 0) sentences.push("Nothing else is linked to this contact.");
  return { title: `Delete ${impact.name}?`, body: sentences.join(" ") };
}

export function dealDeleteMessage(impact: DeleteImpact["deal"]): DeleteMessage {
  const body =
    impact.activity_count === 0
      ? "It has no activities."
      : impact.activity_count === 1
        ? "Its activity will be deleted."
        : `Its ${pluralize(impact.activity_count, "activity", "activities")} will be deleted.`;
  return { title: `Delete ${impact.name}?`, body };
}
