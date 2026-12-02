// F12-F14: totals, drop neighbours, and applying and undoing a move.
import type { Deal, PipelineColumn } from "../api/types";
import { STAGES, type Stage } from "./deals";
import { boardTotals, cardTitle, columnTotals, moveCard, neighboursOf, replaceDeal } from "./pipeline";

const TODAY = "2026-11-18";

function deal(id: number, stage: Stage, valueDollars: number, probability: number, closeDate = "2026-12-31"): Deal {
  return {
    id,
    name: `Deal ${id}`,
    organization_id: 1,
    organization_name: "Acme",
    main_contact_id: null,
    main_contact_name: null,
    stage,
    value_cents: valueDollars * 100,
    probability,
    expected_revenue_cents: Math.round((valueDollars * 100 * probability) / 100),
    close_date: closeDate,
    position: id,
    is_late: false,
    created_at: "",
    updated_at: "",
  };
}

function board(): PipelineColumn[] {
  const deals: Record<Stage, Deal[]> = {
    New: [deal(1, "New", 10_000, 10), deal(2, "New", 20_000, 10)],
    Qualified: [deal(3, "Qualified", 8_000, 30)], // hand-set 30%
    Proposal: [deal(4, "Proposal", 40_000, 50), deal(5, "Proposal", 4_000, 50), deal(6, "Proposal", 6_000, 50)],
    Negotiation: [],
    Won: [deal(7, "Won", 50_000, 100)],
    Lost: [deal(8, "Lost", 9_000, 0)],
  };
  return STAGES.map((stage) => ({ stage, deals: deals[stage], hidden_count: 0 }));
}

const ids = (columns: PipelineColumn[], stage: Stage) =>
  columns.find((column) => column.stage === stage)!.deals.map((item) => item.id);

test("F12: column and board totals, before and after a move; Won and Lost are left out of the board", () => {
  const columns = board();
  expect(columnTotals(columns[0].deals)).toEqual({ count: 2, valueCents: 3_000_000, expectedCents: 300_000 });
  expect(boardTotals(columns)).toEqual({ count: 6, valueCents: 8_800_000, expectedCents: 300_000 + 240_000 + 2_500_000 });

  const moved = moveCard(columns, 2, "Negotiation", 0, undefined, TODAY);
  expect(columnTotals(moved[0].deals)).toEqual({ count: 1, valueCents: 1_000_000, expectedCents: 100_000 });
  expect(columnTotals(moved[3].deals)).toEqual({ count: 1, valueCents: 2_000_000, expectedCents: 1_500_000 });
  expect(boardTotals(moved).expectedCents).toBe(100_000 + 240_000 + 2_500_000 + 1_500_000);

  const won = moveCard(columns, 4, "Won", 0, undefined, TODAY);
  expect(boardTotals(won)).toEqual({ count: 5, valueCents: 4_800_000, expectedCents: 300_000 + 240_000 + 500_000 });
});

test("F13: neighbours for a drop at the top, middle, bottom and in an empty column", () => {
  const columns = board();
  expect(neighboursOf(moveCard(columns, 1, "Proposal", 0), 1)).toEqual({ stage: "Proposal", before_id: null, after_id: 4 });
  expect(neighboursOf(moveCard(columns, 1, "Proposal", 1), 1)).toEqual({ stage: "Proposal", before_id: 4, after_id: 5 });
  expect(neighboursOf(moveCard(columns, 1, "Proposal", 3), 1)).toEqual({ stage: "Proposal", before_id: 6, after_id: null });
  expect(neighboursOf(moveCard(columns, 1, "Proposal", 99), 1)).toEqual({ stage: "Proposal", before_id: 6, after_id: null });
  expect(neighboursOf(moveCard(columns, 1, "Negotiation", 0), 1)).toEqual({ stage: "Negotiation", before_id: null, after_id: null });
  // Within its own column.
  const reordered = moveCard(columns, 6, "Proposal", 0);
  expect(ids(reordered, "Proposal")).toEqual([6, 4, 5]);
  expect(neighboursOf(reordered, 6)).toEqual({ stage: "Proposal", before_id: null, after_id: 4 });
});

test("F14: a move applies the stage's probability, and moving back restores the original exactly", () => {
  const columns = board();
  const original = columns[1].deals[0]; // Qualified at a hand-set 30%
  const moved = moveCard(columns, 3, "Proposal", 1, original, TODAY);
  const card = moved[2].deals[1];
  expect(card).toMatchObject({ id: 3, stage: "Proposal", probability: 50, expected_revenue_cents: 400_000 });
  expect(columns[1].deals[0].probability).toBe(30); // input not changed

  const back = moveCard(moved, 3, "Qualified", 0, original, TODAY);
  expect(back).toEqual(columns);

  const late = moveCard(board(), 5, "New", 0, undefined, "2027-02-01");
  expect(late[0].deals[0].is_late).toBe(true);
  const lateWon = moveCard(late, 5, "Won", 0, undefined, "2027-02-01");
  expect(lateWon[4].deals[0].is_late).toBe(false);

  const saved = { ...card, probability: 50, position: 4.5 };
  expect(replaceDeal(moved, saved)[2].deals[1].position).toBe(4.5);
});

test("card titles leave out the organization, as in mockup A", () => {
  expect(cardTitle({ name: "Acme - 50 seat licence", organization_name: "Acme" })).toBe("50 seat licence");
  expect(cardTitle({ name: "Acme - pilot", organization_name: "Acme" })).toBe("Pilot");
  expect(cardTitle({ name: "Renewal for Acme", organization_name: "Acme" })).toBe("Renewal for Acme");
  expect(cardTitle({ name: "Acme - ", organization_name: "Acme" })).toBe("Acme - ");
  expect(cardTitle({ name: "Orphan deal", organization_name: null })).toBe("Orphan deal");
});
