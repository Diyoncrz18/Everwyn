import assert from "node:assert/strict";
import { test } from "node:test";

import {
  type Budget,
  budgetStatus,
  budgetUsage,
  categoryKey,
  parseAmount,
  perDayLeft,
  percentUsed,
} from "./budgets.ts";

const budget = (category: string, amount: number, id = category): Budget => ({
  id,
  category,
  amount,
});

test("a category's key ignores case and outer spaces", () => {
  assert.equal(categoryKey("  Makan Siang "), "makan siang");
});

test("every spelling of a category counts toward its one budget", () => {
  const { rows } = budgetUsage(
    [budget("Makan", 2_000_000)],
    [
      { category: "makan", total: 100_000 },
      { category: " Makan ", total: 200_000 },
      { category: "MAKAN", total: 300_000 },
    ],
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].spent, 600_000);
  assert.equal(rows[0].left, 1_400_000);
  assert.equal(rows[0].share, 0.3);
});

test("spending without a budget is listed once per category, not uncategorized", () => {
  const { unbudgeted } = budgetUsage(
    [budget("Makan", 2_000_000)],
    [
      { category: "Sewa", total: 1_800_000 },
      { category: "Tanpa kategori", total: 900_000 },
      { category: "peralatan", total: 80_000 },
      { category: "Peralatan", total: 900_000 },
      { category: "makan", total: 50_000 },
    ],
  );
  assert.deepEqual(unbudgeted, [
    { category: "Sewa", total: 1_800_000 },
    { category: "Peralatan", total: 980_000 },
  ]);
});

test("status is safe under 80%, warning up to 100%, over past it", () => {
  assert.equal(budgetStatus(0, 1000), "safe");
  assert.equal(budgetStatus(799, 1000), "safe");
  assert.equal(budgetStatus(800, 1000), "warning");
  assert.equal(budgetStatus(1000, 1000), "warning");
  assert.equal(budgetStatus(1001, 1000), "over");
});

test("a budget with no spending has nothing spent", () => {
  const { rows } = budgetUsage([budget("Hiburan", 500_000)], []);
  assert.deepEqual(rows, [
    {
      ...budget("Hiburan", 500_000),
      spent: 0,
      left: 500_000,
      share: 0,
      status: "safe",
    },
  ]);
});

test("no budgets and no spending give zero totals", () => {
  assert.deepEqual(budgetUsage([], []), {
    rows: [],
    unbudgeted: [],
    summary: { count: 0, amount: 0, spent: 0, left: 0 },
  });
});

test("sums every budget, overspent ones included", () => {
  const { summary, rows } = budgetUsage(
    [budget("Belanja", 600_000), budget("Makan", 2_000_000)],
    [
      { category: "Belanja", total: 760_000 },
      { category: "Makan", total: 1_700_000 },
    ],
  );
  assert.deepEqual(summary, {
    count: 2,
    amount: 2_600_000,
    spent: 2_460_000,
    left: 140_000,
  });
  assert.equal(rows[0].left, -160_000);
  assert.equal(rows[0].status, "over");
});

test("the most used budget comes first, then by name", () => {
  const { rows } = budgetUsage(
    [
      budget("Tagihan", 1000),
      budget("belanja", 1000),
      budget("Makan", 1000),
      budget("Anak", 1000),
    ],
    [
      { category: "Makan", total: 500 },
      { category: "Tagihan", total: 900 },
    ],
  );
  assert.deepEqual(
    rows.map((row) => row.category),
    ["Tagihan", "Makan", "Anak", "belanja"],
  );
});

test("money left per day counts today", () => {
  assert.equal(perDayLeft(310_000, "2026-12", "2026-12-01"), 10_000);
  assert.equal(perDayLeft(300_000, "2026-12", "2026-12-31"), 300_000);
  assert.equal(perDayLeft(300_000, "2026-11", "2026-12-18"), null);
  assert.equal(perDayLeft(0, "2026-12", "2026-12-18"), null);
  assert.equal(perDayLeft(-5, "2026-12", "2026-12-18"), null);
});

test("the percent used rounds down, so it never reads as the next status", () => {
  assert.equal(percentUsed(0, 1000), "0%");
  assert.equal(percentUsed(799, 1000), "79,9%");
  assert.equal(percentUsed(290_000, 1_000_000), "29%");
  assert.equal(percentUsed(1001, 1000), "100,1%");
  assert.equal(percentUsed(25_000, 1000), "2.500%");
  assert.equal(percentUsed(5, 0), "0%");
});

test("an amount is a plain whole number of rupiah from 1 to under 1 trillion", () => {
  assert.equal(parseAmount("2000000"), 2_000_000);
  assert.equal(parseAmount("999999999999"), 999_999_999_999);
  for (const wrong of [
    "",
    "0",
    "500.000",
    "1.5",
    "2e6",
    "0x1E8480",
    "-5",
    "1000000000000",
  ])
    assert.equal(parseAmount(wrong), null, wrong);
});
