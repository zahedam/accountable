// Money, percentages and dates, formatted the same way everywhere.
import { differenceInCalendarDays, format, isValid, parseISO } from "date-fns";

const wholeDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const plainNumber = new Intl.NumberFormat("en-US");

/** Whole dollars from cents: 1250000 -> "$12,500". */
export function formatMoney(cents: number): string {
  return wholeDollars.format(Math.round(cents / 100));
}

/** Short form for chart axes: "$40k", "$1.2M", "$0". */
export function formatMoneyShort(cents: number): string {
  const dollars = cents / 100;
  const absolute = Math.abs(dollars);
  if (absolute >= 1_000_000) {
    return `$${trimZero((dollars / 1_000_000).toFixed(1))}M`;
  }
  if (absolute >= 1_000) {
    return `$${trimZero((dollars / 1_000).toFixed(absolute >= 100_000 ? 0 : 1))}k`;
  }
  return `$${Math.round(dollars)}`;
}

function trimZero(text: string): string {
  return text.endsWith(".0") ? text.slice(0, -2) : text;
}

export function formatNumber(value: number): string {
  return plainNumber.format(value);
}

export function formatPercent(value: number): string {
  return `${value}%`;
}

/** Dollars typed in a form ("12,500" or "12500.50") to cents, or null when not a number. */
export function parseDollarsToCents(text: string): number | null {
  const cleaned = text.replace(/[$,\s]/g, "");
  if (cleaned === "" || !/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}

export function centsToDollarInput(cents: number): string {
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? String(dollars) : dollars.toFixed(2);
}

export function toDate(value: string | Date): Date {
  return typeof value === "string" ? parseISO(value) : value;
}

/** "15 Jan 2027". */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = toDate(value);
  return isValid(date) ? format(date, "d MMM yyyy") : "";
}

/** "15 Jan", for lists where the year is obvious. */
export function formatShortDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = toDate(value);
  return isValid(date) ? format(date, "d MMM") : "";
}

/** "Today, 10:42", "Yesterday, 16:30" or "27 Nov, 14:20". */
export function formatWhen(value: string, today: Date = new Date()): string {
  const date = toDate(value);
  if (!isValid(date)) return "";
  const days = differenceInCalendarDays(today, date);
  const time = format(date, "HH:mm");
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return `${format(date, "d MMM")}, ${time}`;
}

/** "Monday 30 November 2026". */
export function formatLongDate(value: Date): string {
  return format(value, "EEEE d MMMM yyyy");
}

/** Today as YYYY-MM-DD in local time. */
export function todayIso(today: Date = new Date()): string {
  return format(today, "yyyy-MM-dd");
}

export function greeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}
