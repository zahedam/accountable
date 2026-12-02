// Board logic with no React in it: totals, moving a card, and the neighbours the server needs.
import type { Deal, PipelineColumn } from "../api/types";
import { STAGE_PROBABILITY, expectedRevenueCents, isLate, isOpenStage, type Stage } from "./deals";
import { todayIso } from "./format";

export type Totals = { count: number; valueCents: number; expectedCents: number };

export function columnTotals(deals: Deal[]): Totals {
  return deals.reduce(
    (totals, deal) => ({
      count: totals.count + 1,
      valueCents: totals.valueCents + deal.value_cents,
      expectedCents: totals.expectedCents + deal.expected_revenue_cents,
    }),
    { count: 0, valueCents: 0, expectedCents: 0 },
  );
}

/** Board totals count open deals only (R14, R53). */
export function boardTotals(columns: PipelineColumn[]): Totals {
  return columnTotals(columns.filter((column) => isOpenStage(column.stage)).flatMap((column) => column.deals));
}

export function findColumnOf(columns: PipelineColumn[], dealId: number): PipelineColumn | undefined {
  return columns.find((column) => column.deals.some((deal) => deal.id === dealId));
}

/** The deal as it would be at `stage`: the stage's usual probability, unless it's back at its original stage. */
export function dealAtStage(deal: Deal, stage: Stage, original: Deal, today: string = todayIso()): Deal {
  if (stage === original.stage) {
    return { ...original, position: deal.position };
  }
  const probability = STAGE_PROBABILITY[stage];
  return {
    ...deal,
    stage,
    probability,
    expected_revenue_cents: expectedRevenueCents(deal.value_cents, probability),
    is_late: isLate(stage, deal.close_date, today),
  };
}

/**
 * Moves a card to `toStage` at `toIndex` (its index in the target column once moved).
 * Returns new columns; the input is not changed.
 */
export function moveCard(
  columns: PipelineColumn[],
  dealId: number,
  toStage: Stage,
  toIndex: number,
  original?: Deal,
  today: string = todayIso(),
): PipelineColumn[] {
  const from = findColumnOf(columns, dealId);
  if (!from) return columns;
  const card = from.deals.find((deal) => deal.id === dealId)!;
  const moved = dealAtStage(card, toStage, original ?? card, today);
  return columns.map((column) => {
    let deals = column.deals.filter((deal) => deal.id !== dealId);
    if (column.stage === toStage) {
      const index = Math.max(0, Math.min(toIndex, deals.length));
      deals = [...deals.slice(0, index), moved, ...deals.slice(index)];
    }
    return deals === column.deals ? column : { ...column, deals };
  });
}

/** The cards just above and below `dealId` in its column, for POST /api/pipeline/move. */
export function neighboursOf(columns: PipelineColumn[], dealId: number): { stage: Stage; before_id: number | null; after_id: number | null } {
  const column = findColumnOf(columns, dealId);
  if (!column) throw new Error(`Deal ${dealId} is not on the board`);
  const index = column.deals.findIndex((deal) => deal.id === dealId);
  return {
    stage: column.stage,
    before_id: index > 0 ? column.deals[index - 1].id : null,
    after_id: index < column.deals.length - 1 ? column.deals[index + 1].id : null,
  };
}

/** Puts the server's copy of a deal in place of the board's. */
export function replaceDeal(columns: PipelineColumn[], saved: Deal): PipelineColumn[] {
  return columns.map((column) =>
    column.deals.some((deal) => deal.id === saved.id)
      ? { ...column, deals: column.deals.map((deal) => (deal.id === saved.id ? saved : deal)) }
      : column,
  );
}

/** The card's title: the deal name without its organization in front, as in mockup A ("Acme - 50 seat licence" -> "50 seat licence"). */
export function cardTitle(deal: Pick<Deal, "name" | "organization_name">): string {
  const prefix = deal.organization_name ? `${deal.organization_name} - ` : "";
  if (prefix && deal.name.startsWith(prefix) && deal.name.length > prefix.length) {
    const rest = deal.name.slice(prefix.length);
    return rest.charAt(0).toUpperCase() + rest.slice(1);
  }
  return deal.name;
}

/** Cards whose name or organization contains the search text. */
export function matchesSearch(deal: Deal, query: string): boolean {
  const text = query.trim().toLowerCase();
  if (!text) return true;
  return deal.name.toLowerCase().includes(text) || (deal.organization_name ?? "").toLowerCase().includes(text);
}
