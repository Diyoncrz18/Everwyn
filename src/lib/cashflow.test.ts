import assert from "node:assert/strict";
import { test } from "node:test";

import {
  cashflowStart,
  categoryTotals,
  compareMonths,
  groupDays,
  monthlyTotals,
  parseMonth,
  parsePeriod,
  percentChange,
  periodStart,
  PERIODS,
  segmentAt,
  summarizeCashflow,
  topCategories,
} from "./cashflow.ts";
import { addMonths, daysIn } from "./dates.ts";

const row = (occurred_on: string, income: number, expense: number) => ({
  occurred_on,
  income,
  expense,
  transaction_count: 1,
});

test("splits the last 30 days from the 30 before, across months", () => {
  const result = summarizeCashflow(
    [
      row("2026-03-01", 100, 40),
      row("2026-01-31", 50, 0),
      row("2026-01-30", 10, 30),
    ],
    "2026-03-01",
    30,
  );

  assert.equal(result.days.length, 30);
  assert.equal(result.days[0].date, "2026-01-31");
  assert.equal(result.days.at(-1)?.date, "2026-03-01");
  assert.deepEqual(result.current, {
    income: 150,
    expense: 40,
    net: 110,
    count: 2,
  });
  assert.equal(result.previous.net, -20);
  assert.equal(cashflowStart("2026-03-01", 30), "2026-01-01");
});

test("percent change handles zero and negative starting points", () => {
  assert.equal(percentChange(150, 100), 50);
  assert.equal(percentChange(10, -20), 150);
  assert.equal(percentChange(10, 0), null);
});

test("only offered periods are accepted from the URL", () => {
  assert.equal(parsePeriod("90"), 90);
  assert.equal(parsePeriod("9999"), 30);
  assert.equal(parsePeriod(["7", "90"]), 30);
  assert.equal(parsePeriod(undefined), 30);
});

test("a period starts on the first of its days, the same day the summary starts", () => {
  assert.equal(periodStart("2026-12-20", 7), "2026-12-14");
  assert.equal(periodStart("2026-03-01", 30), "2026-01-31");
  for (const period of PERIODS)
    assert.equal(
      periodStart("2026-03-01", period),
      summarizeCashflow([], "2026-03-01", period).days[0].date,
    );
});

test("groups every offered period into at most 10 bars without losing money", () => {
  for (const [period, bars] of [
    [7, 7],
    [30, 10],
    [90, 10],
  ]) {
    const { days } = summarizeCashflow(
      [row("2026-03-01", 100, 40)],
      "2026-03-01",
      period,
    );
    const groups = groupDays(days);
    assert.equal(groups.length, bars);
    assert.equal(groups.at(-1)?.to, "2026-03-01");
    assert.equal(groups.at(-1)?.income, 100);
  }
});

test("folds small categories and maps positions to segments", () => {
  const rows = [5, 3, 2, 1].map((total) => ({ category: `c${total}`, total }));
  assert.deepEqual(topCategories(rows).at(-1), {
    category: "Kategori lain",
    total: 3,
  });
  assert.equal(topCategories(rows.slice(0, 3)).length, 3);
  assert.equal(segmentAt(0.4, [0.5, 0.2]), 0);
  assert.equal(segmentAt(0.6, [0.5, 0.2]), 1);
  assert.equal(segmentAt(0.9, [0.5, 0.2]), -1);
});

test("moves between months and rejects months it cannot show", () => {
  assert.equal(addMonths("2026-12", 1), "2027-01");
  assert.equal(addMonths("2026-01", -1), "2025-12");
  assert.equal(parseMonth("2026-02", "2026-03-31"), "2026-02");
  for (const value of ["2026-04", "2026-13", "abc", undefined, ["2026-01"]]) {
    assert.equal(parseMonth(value, "2026-03-31"), "2026-03");
  }
});

test("totals months across a year end, including empty ones", () => {
  assert.deepEqual(
    monthlyTotals(
      [
        row("2025-11-30", 5, 1),
        row("2026-01-01", 7, 2),
        row("2026-01-31", 1, 1),
      ],
      "2026-01",
      3,
    ),
    [
      { month: "2025-11", income: 5, expense: 1 },
      { month: "2025-12", income: 0, expense: 0 },
      { month: "2026-01", income: 8, expense: 3 },
    ],
  );
});

test("a running month is compared with the same days of the month before", () => {
  const rows = [
    row("2026-02-10", 100, 0),
    row("2026-02-28", 900, 0),
    row("2026-03-10", 50, 20),
  ];
  const running = compareMonths(rows, "2026-03", "2026-03-10");
  assert.deepEqual(running.current, { income: 50, expense: 20, days: 10 });
  assert.deepEqual(running.previous, { income: 100, expense: 0, days: 10 });

  // The last days of a long month still cover all of a shorter one.
  assert.deepEqual(compareMonths(rows, "2026-03", "2026-03-31").previous, {
    income: 1000,
    expense: 0,
    days: 28,
  });
  // A finished month is compared with the whole month before it.
  assert.deepEqual(compareMonths(rows, "2026-03", "2026-04-02").previous, {
    income: 1000,
    expense: 0,
    days: 28,
  });
  assert.equal(daysIn("2028-02"), 29);
  assert.equal(daysIn("2026-12"), 31);
});

test("adds up categories, largest first", () => {
  assert.deepEqual(
    categoryTotals([
      { category: "Makan", amount: 2 },
      { category: null, amount: 4 },
      { category: "Makan", amount: 3 },
    ]),
    [
      { category: "Makan", total: 5 },
      { category: "Tanpa kategori", total: 4 },
    ],
  );
});
