import assert from "node:assert/strict";
import { test } from "node:test";

import {
  type Bill,
  billStatus,
  billSummary,
  dueDayFor,
  dueLabel,
  isDate,
  repeatLabel,
} from "./bills.ts";

const bill = (next_due_on: string, changes: Partial<Bill> = {}): Bill => ({
  id: next_due_on,
  name: "Listrik",
  amount: 350_000,
  category: "Tagihan",
  repeat: "monthly",
  due_day: Number(next_due_on.slice(8)),
  next_due_on,
  active: true,
  notes: null,
  ...changes,
});

const today = "2027-01-20";

test("a bill due before today is late", () => {
  assert.equal(billStatus(bill("2027-01-19"), today), "late");
  assert.equal(billStatus(bill("2026-11-05"), today), "late");
});

test("a bill due today up to 7 days on is soon", () => {
  assert.equal(billStatus(bill("2027-01-20"), today), "soon");
  assert.equal(billStatus(bill("2027-01-27"), today), "soon");
});

test("a bill due 8 days on or later is scheduled", () => {
  assert.equal(billStatus(bill("2027-01-28"), today), "later");
});

test("a stopped bill is stopped whatever its date", () => {
  for (const date of ["2027-01-01", "2027-01-20", "2027-06-01"])
    assert.equal(billStatus(bill(date, { active: false }), today), "stopped");
});

test("a monthly bill repeats on its day of the month", () => {
  assert.equal(repeatLabel(bill("2027-02-05")), "Bulanan, tiap tanggal 5");
  // Paid in a short month, it still names the day it returns to.
  assert.equal(
    repeatLabel(bill("2027-02-28", { due_day: 31 })),
    "Bulanan, tiap tanggal 31",
  );
});

test("a yearly bill repeats on its day and month", () => {
  assert.equal(
    repeatLabel(bill("2027-03-12", { repeat: "yearly" })),
    "Tahunan, tiap 12 Maret",
  );
});

test("the summary counts what is due by the end of this month, late ones included", () => {
  const summary = billSummary(
    [
      bill("2026-11-05", { amount: 400_000 }), // late by two months, counted once
      bill("2027-01-23", { amount: 350_000 }),
      bill("2027-01-31", { amount: 1_800_000 }),
      bill("2027-02-01", { amount: 55_000 }), // next month
      bill("2027-01-25", { amount: 300_000, active: false }),
    ],
    [{ amount: 362_500 }, { amount: 92_500 }],
    today,
  );
  assert.deepEqual(summary, {
    unpaid: 2_550_000,
    unpaidCount: 3,
    lateCount: 1,
    paid: 455_000,
    paidCount: 2,
    perMonth: 2_605_000,
    activeCount: 4,
  });
});

test("the cost per month adds a twelfth of each yearly bill", () => {
  const { perMonth } = billSummary(
    [
      bill("2027-03-12", { repeat: "yearly", amount: 200_000 }),
      bill("2027-02-05", { amount: 400_000 }),
    ],
    [],
    today,
  );
  assert.equal(Math.round(perMonth), 416_667);
});

test("no bills and no payments sum to 0", () => {
  assert.deepEqual(billSummary([], [], today), {
    unpaid: 0,
    unpaidCount: 0,
    lateCount: 0,
    paid: 0,
    paidCount: 0,
    perMonth: 0,
    activeCount: 0,
  });
});

test("the due label says how late, how soon, or when", () => {
  assert.equal(dueLabel(bill("2027-01-18"), today), "Terlambat 2 hari");
  assert.equal(dueLabel(bill("2027-01-20"), today), "Hari ini");
  assert.equal(dueLabel(bill("2027-01-21"), today), "Besok");
  assert.equal(dueLabel(bill("2027-01-23"), today), "Dalam 3 hari");
  assert.equal(dueLabel(bill("2027-03-12"), today), "Terjadwal, 12 Mar");
  assert.equal(dueLabel(bill("2028-03-12"), today), "Terjadwal, 12 Mar 2028");
  assert.equal(
    dueLabel(bill("2027-01-18", { active: false }), today),
    "Berhenti",
  );
});

test("a bill keeps its day when saved with the same date and repeat", () => {
  const shown = { next_due_on: "2027-02-28", due_day: 31, repeat: "monthly" };
  assert.equal(dueDayFor("2027-02-28", "monthly", shown), 31);
  assert.equal(dueDayFor("2027-02-27", "monthly", shown), 27);
  assert.equal(dueDayFor("2027-03-05", "monthly"), 5);
});

test("a bill made yearly takes the day of its date, not 31 February", () => {
  const shown = { next_due_on: "2027-02-28", due_day: 31, repeat: "monthly" };
  assert.equal(dueDayFor("2027-02-28", "yearly", shown), 28);
});

test("a date is a real YYYY-MM-DD day", () => {
  assert.equal(isDate("2027-02-28"), true);
  assert.equal(isDate("2028-02-29"), true);
  for (const value of [
    "2027-02-30",
    "2027-02-29",
    "2027-13-01",
    "",
    "2027-2-3",
    "0000-01-01",
    "20270101",
  ])
    assert.equal(isDate(value), false, value);
});
