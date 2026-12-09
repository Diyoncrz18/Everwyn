import { addDays } from "./dates.ts";

export const PERIODS = [7, 30, 90];
const DEFAULT_PERIOD = 30;

type DailyRow = {
  occurred_on: string | null;
  income: number | null;
  expense: number | null;
  transaction_count: number | null;
};

/** Reads the period from the URL, ignoring values that are not offered. */
export const parsePeriod = (value: unknown) =>
  PERIODS.find((days) => String(days) === value) ?? DEFAULT_PERIOD;

/** First day needed to compare the period with the equally long one before it. */
export const cashflowStart = (today: string, period: number) =>
  addDays(today, 1 - 2 * period);

export function summarizeCashflow(
  rows: DailyRow[],
  today: string,
  period: number,
) {
  const byDate = new Map(rows.map((row) => [row.occurred_on, row]));
  const days = Array.from({ length: 2 * period }, (_, index) => {
    const date = addDays(cashflowStart(today, period), index);
    const row = byDate.get(date);
    return {
      date,
      income: row?.income ?? 0,
      expense: row?.expense ?? 0,
      count: row?.transaction_count ?? 0,
    };
  });
  const total = (range: typeof days) => {
    const income = range.reduce((sum, day) => sum + day.income, 0);
    const expense = range.reduce((sum, day) => sum + day.expense, 0);
    const count = range.reduce((sum, day) => sum + day.count, 0);
    return { income, expense, net: income - expense, count };
  };

  return {
    days: days.slice(period),
    current: total(days.slice(period)),
    previous: total(days.slice(0, period)),
  };
}

/** Percentage change, or null when there is no earlier value to compare with. */
export function percentChange(current: number, previous: number) {
  if (previous === 0) return null;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

/** Groups days into at most 10 equal bars, each labelled by its first day. */
export function groupDays(
  days: { date: string; income: number; expense: number }[],
) {
  const size = Math.ceil(days.length / 10);
  return Array.from({ length: Math.ceil(days.length / size) }, (_, index) => {
    const group = days.slice(index * size, (index + 1) * size);
    return {
      from: group[0].date,
      to: group[group.length - 1].date,
      income: group.reduce((sum, day) => sum + day.income, 0),
      expense: group.reduce((sum, day) => sum + day.expense, 0),
    };
  });
}

/** Keeps at most three categories, folding the smallest into "Kategori lain". */
export function topCategories(rows: { category: string; total: number }[]) {
  if (rows.length <= 3) return rows;
  const rest = rows.slice(2).reduce((sum, row) => sum + row.total, 0);
  return [...rows.slice(0, 2), { category: "Kategori lain", total: rest }];
}

/** Index of the segment covering a 0-1 position, or -1 past the last one. */
export function segmentAt(position: number, shares: number[]) {
  let end = 0;
  return shares.findIndex((share) => position < (end += share));
}

/** Reads a YYYY-MM month from the URL, falling back to the current month. */
export function parseMonth(value: unknown, today: string) {
  const current = today.slice(0, 7);
  return typeof value === "string" &&
    /^20\d\d-(0[1-9]|1[0-2])$/.test(value) &&
    value < current
    ? value
    : current;
}
