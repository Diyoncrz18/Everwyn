import assert from "node:assert/strict";
import { test } from "node:test";

import {
  byDue,
  byLastPayment,
  type Debt,
  type DebtPayment,
  debtDueLabel,
  debtStatus,
  debtSummary,
  withBalance,
} from "./debts.ts";

const debt = (id: string, changes: Partial<Debt> = {}): Debt => ({
  id,
  kind: "payable",
  person: "Koperasi kantor",
  amount: 1_000_000,
  started_on: "2026-12-01",
  due_on: null,
  notes: null,
  ...changes,
});

const payment = (
  debt_id: string,
  amount: number,
  paid_on: string,
): DebtPayment => ({
  id: `${debt_id}-${paid_on}`,
  debt_id,
  amount,
  paid_on,
  note: null,
});

/** The debts as the pages read them, each with its own payments embedded. */
const balance = (debts: Debt[], payments: DebtPayment[]) =>
  withBalance(
    debts.map((debt) => ({
      ...debt,
      debt_payments: payments.filter((row) => row.debt_id === debt.id),
    })),
  );

/** One debt with what is left of it. */
const open = (changes: Partial<Debt> = {}, paid = 0) =>
  balance(
    [debt("a", changes)],
    paid ? [payment("a", paid, "2026-12-10")] : [],
  )[0];

const today = "2027-01-20";

test("a balance adds up each debt's own payments, newest first", () => {
  const [first, second] = balance(
    [debt("a"), debt("b", { amount: 500_000 })],
    [
      payment("a", 200_000, "2026-12-05"),
      payment("b", 100_000, "2026-12-06"),
      payment("a", 300_000, "2027-01-02"),
    ],
  );
  assert.equal(first.paid, 500_000);
  assert.equal(first.left, 500_000);
  assert.deepEqual(
    first.payments.map((row) => row.paid_on),
    ["2027-01-02", "2026-12-05"],
  );
  assert.equal(second.paid, 100_000);
  assert.equal(second.left, 400_000);
});

test("a debt without payments has paid nothing", () => {
  const [row] = balance([debt("a")], []);
  assert.equal(row.paid, 0);
  assert.equal(row.left, 1_000_000);
  assert.deepEqual(row.payments, []);
});

test("a debt with nothing left is paid, whatever its date", () => {
  for (const due_on of [null, "2027-01-01", "2027-01-20", "2027-06-01"])
    assert.equal(debtStatus(open({ due_on }, 1_000_000), today), "paid");
});

test("a debt due before today is late", () => {
  assert.equal(debtStatus(open({ due_on: "2027-01-19" }), today), "late");
});

test("a debt due today up to 7 days on is soon", () => {
  assert.equal(debtStatus(open({ due_on: "2027-01-20" }), today), "soon");
  assert.equal(debtStatus(open({ due_on: "2027-01-27" }), today), "soon");
});

test("a debt due 8 days on is scheduled", () => {
  assert.equal(debtStatus(open({ due_on: "2027-01-28" }), today), "later");
});

test("a debt without a due date is open", () => {
  assert.equal(debtStatus(open(), today), "open");
});

test("the due label says paid, how late, how soon, or when", () => {
  const label = (due_on: string | null, paid = 0) =>
    debtDueLabel(open({ due_on }, paid), today);
  assert.equal(label("2027-01-16", 1_000_000), "Lunas");
  assert.equal(label("2027-01-16"), "Terlambat 4 hari");
  assert.equal(label("2027-01-20"), "Hari ini");
  assert.equal(label("2027-01-21"), "Besok");
  assert.equal(label("2027-01-25"), "Dalam 5 hari");
  assert.equal(label("2027-03-12"), "Jatuh tempo 12 Mar");
  assert.equal(label("2028-03-12"), "Jatuh tempo 12 Mar 2028");
  assert.equal(label(null), "Tanpa jatuh tempo");
});

test("the summary adds what is left of unpaid debts, per kind", () => {
  const debts = balance(
    [
      debt("a", { amount: 5_000_000, due_on: "2027-01-25" }),
      debt("b", { amount: 200_000 }),
      debt("c", { amount: 750_000, due_on: "2026-12-30" }), // paid off
      debt("d", {
        kind: "receivable",
        amount: 1_500_000,
        due_on: "2027-02-09",
      }),
      debt("e", { kind: "receivable", amount: 300_000, due_on: "2027-01-16" }),
    ],
    [
      payment("a", 2_000_000, "2027-01-02"),
      payment("c", 750_000, "2027-01-02"),
      payment("d", 500_000, "2027-01-10"),
    ],
  );
  assert.deepEqual(debtSummary(debts, today), {
    payable: 3_200_000,
    payableCount: 2,
    payableLate: 0,
    receivable: 1_300_000,
    receivableCount: 2,
    receivableLate: 1,
    net: -1_900_000,
  });
});

test("no debts sum to 0", () => {
  assert.deepEqual(debtSummary([], today), {
    payable: 0,
    payableCount: 0,
    payableLate: 0,
    receivable: 0,
    receivableCount: 0,
    receivableLate: 0,
    net: 0,
  });
});

test("unpaid debts go by due date, those without one last, then by start", () => {
  const rows = balance(
    [
      debt("none, started late", { started_on: "2026-12-05" }),
      debt("later", { due_on: "2027-02-01" }),
      debt("none, started early", { started_on: "2026-11-01" }),
      debt("sooner", { due_on: "2027-01-22", started_on: "2026-12-20" }),
      debt("sooner, started first", { due_on: "2027-01-22" }),
    ],
    [],
  );
  assert.deepEqual(
    rows.sort(byDue).map((row) => row.id),
    [
      "sooner, started first",
      "sooner",
      "later",
      "none, started early",
      "none, started late",
    ],
  );
});

test("paid debts go by their last payment, newest first", () => {
  const rows = balance(
    [debt("old"), debt("new"), debt("middle")],
    [
      payment("old", 1_000_000, "2026-12-10"),
      payment("new", 400_000, "2026-12-11"),
      payment("new", 600_000, "2027-01-15"),
      payment("middle", 1_000_000, "2027-01-02"),
    ],
  );
  assert.deepEqual(
    rows.sort(byLastPayment).map((row) => row.id),
    ["new", "middle", "old"],
  );
});
