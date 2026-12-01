// Stages, their colors, and the late and expected revenue rules as shown in the browser.
import { todayIso } from "./format";

export const STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"] as const;
export type Stage = (typeof STAGES)[number];
export const OPEN_STAGES: readonly Stage[] = ["New", "Qualified", "Proposal", "Negotiation"];

export const STAGE_PROBABILITY: Record<Stage, number> = {
  New: 10,
  Qualified: 25,
  Proposal: 50,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
};

type StageStyle = { color: string; text: string; badgeWeight: number };

// Concern 1: open stages take the brand colors in order, Won is Midnight, Lost is grey.
export const STAGE_STYLE: Record<Stage, StageStyle> = {
  New: { color: "var(--sea-green)", text: "var(--midnight)", badgeWeight: 600 },
  Qualified: { color: "var(--marigold)", text: "var(--midnight)", badgeWeight: 600 },
  Proposal: { color: "var(--coral)", text: "var(--midnight)", badgeWeight: 600 },
  Negotiation: { color: "var(--cerulean)", text: "#ffffff", badgeWeight: 700 },
  Won: { color: "var(--midnight)", text: "#ffffff", badgeWeight: 600 },
  Lost: { color: "var(--grey)", text: "var(--midnight)", badgeWeight: 600 },
};

export const CONTACT_STATUSES = ["lead", "qualified", "customer"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export const STATUS_LABEL: Record<ContactStatus, string> = {
  lead: "Lead",
  qualified: "Qualified",
  customer: "Customer",
};

export function isOpenStage(stage: Stage): boolean {
  return OPEN_STAGES.includes(stage);
}

/** R13: open and its close date is before today. */
export function isLate(stage: Stage, closeDate: string, today: string = todayIso()): boolean {
  return isOpenStage(stage) && closeDate < today;
}

/** R14: value x probability / 100, rounded to the nearest cent. */
export function expectedRevenueCents(valueCents: number, probability: number): number {
  return Math.round((valueCents * probability) / 100);
}
