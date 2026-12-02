// F1: money, percentages and dates.
import {
  formatDate,
  formatMoney,
  formatMoneyShort,
  formatPercent,
  formatWhen,
  parseDollarsToCents,
  pluralize,
} from "./format";

test("money shows dollars with the currency sign", () => {
  expect(formatMoney(1_250_000)).toBe("$12,500");
  expect(formatMoney(0)).toBe("$0");
  expect(formatMoney(4_125_050)).toBe("$41,251");
  expect(formatMoney(25_000_000)).toBe("$250,000");
});

test("short money for chart axes", () => {
  expect(formatMoneyShort(4_000_000)).toBe("$40k");
  expect(formatMoneyShort(120_000_000)).toBe("$1.2M");
  expect(formatMoneyShort(100_000_000)).toBe("$1M");
  expect(formatMoneyShort(250_000)).toBe("$2.5k");
  expect(formatMoneyShort(30_000_000)).toBe("$300k");
  expect(formatMoneyShort(0)).toBe("$0");
});

test("percent and plurals", () => {
  expect(formatPercent(75)).toBe("75%");
  expect(pluralize(1, "deal")).toBe("1 deal");
  expect(pluralize(1240, "contact")).toBe("1,240 contacts");
  expect(pluralize(2, "activity", "activities")).toBe("2 activities");
});

test("dates", () => {
  expect(formatDate("2027-01-15")).toBe("15 Jan 2027");
  expect(formatDate(null)).toBe("");
  const today = new Date(2026, 10, 30, 12, 0);
  expect(formatWhen("2026-11-30T10:42:00", today)).toBe("Today, 10:42");
  expect(formatWhen("2026-11-29T16:30:00", today)).toBe("Yesterday, 16:30");
  expect(formatWhen("2026-11-27T14:20:00", today)).toBe("27 Nov, 14:20");
});

test("dollars typed in a form become cents", () => {
  expect(parseDollarsToCents("12,500")).toBe(1_250_000);
  expect(parseDollarsToCents("$99.5")).toBe(9_950);
  expect(parseDollarsToCents("0")).toBe(0);
  expect(parseDollarsToCents("-5")).toBeNull();
  expect(parseDollarsToCents("abc")).toBeNull();
  expect(parseDollarsToCents("")).toBeNull();
});
