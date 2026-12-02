// F2: late check, expected revenue, and every stage has a label and colors.
import { STAGES, STAGE_PROBABILITY, STAGE_STYLE, expectedRevenueCents, isLate } from "./deals";

test("a deal is late only when open and its close date is before today (R13)", () => {
  const today = "2026-11-18";
  for (const stage of STAGES) {
    const open = stage !== "Won" && stage !== "Lost";
    expect(isLate(stage, "2026-11-17", today)).toBe(open);
    expect(isLate(stage, "2026-11-18", today)).toBe(false);
    expect(isLate(stage, "2026-11-19", today)).toBe(false);
  }
});

test("expected revenue is value times probability (R14)", () => {
  expect(expectedRevenueCents(1_000_000, 25)).toBe(250_000);
  expect(expectedRevenueCents(333, 50)).toBe(167);
  expect(expectedRevenueCents(5_000_000, 0)).toBe(0);
});

test("every stage has a probability and colors", () => {
  for (const stage of STAGES) {
    expect(STAGE_PROBABILITY[stage]).toBeGreaterThanOrEqual(0);
    expect(STAGE_STYLE[stage].color).toBeTruthy();
    expect(STAGE_STYLE[stage].text).toBeTruthy();
  }
});
