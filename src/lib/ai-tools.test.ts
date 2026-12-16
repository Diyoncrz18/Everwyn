import assert from "node:assert/strict";
import { test } from "node:test";

import { asSchema } from "ai";

import { newTransaction, period } from "./ai-tools.ts";
import { addDays } from "./dates.ts";
import { toDateString } from "./format.ts";

const accepts = (from: string, to: string) =>
  period.safeParse({ from, to }).success;

test("accepts real dates of at most one year", () => {
  assert.equal(accepts("2026-12-01", "2026-12-31"), true);
  assert.equal(accepts("2026-12-16", "2026-12-16"), true);
  assert.equal(accepts("2024-01-01", "2024-12-31"), true);
  assert.equal(accepts("2026-12-16", "2026-12-01"), false);
  assert.equal(accepts("2020-01-01", "2026-12-31"), false);
  for (const wrong of ["", "2026-02-31", "2026-13-01", "kemarin", "2026-1-1"]) {
    assert.equal(accepts(wrong, "2026-12-31"), false, wrong);
    assert.equal(accepts("2026-12-01", wrong), false, wrong);
  }
});

test("tells the AI which dates it may ask for", async () => {
  const schema = await asSchema(period).jsonSchema;
  assert.deepEqual(schema.required, ["from", "to"]);
  // Some providers refuse a schema with patterns or formats.
  assert.doesNotMatch(JSON.stringify(schema), /"(pattern|format)"/);
});

const today = toDateString(new Date());
const lunch = {
  type: "expense",
  amount: 50_000,
  category: "Makan",
  note: "makan siang",
  occurredOn: today,
};

test("prepares only transactions that the form would also accept", () => {
  for (const right of [
    {},
    { type: "income", amount: 5_000_000, occurredOn: addDays(today, -1) },
    { category: "", note: "" },
    { amount: 999_999_999_999 },
  ])
    assert.equal(
      newTransaction.safeParse({ ...lunch, ...right }).success,
      true,
      JSON.stringify(right),
    );
  for (const wrong of [
    { type: "transfer" },
    { amount: 0 },
    { amount: -50_000 },
    { amount: 0.001 },
    { amount: 1_000_000_000_000 },
    { amount: undefined },
    { category: "x".repeat(61) },
    { note: "x".repeat(201) },
    { occurredOn: "kemarin" },
    { occurredOn: addDays(today, 1) },
  ])
    assert.equal(
      newTransaction.safeParse({ ...lunch, ...wrong }).success,
      false,
      JSON.stringify(wrong),
    );
});

test("gives every transaction its own row id, and never one from the AI", () => {
  const ids = [lunch, lunch, { ...lunch, id: "milik-ai" }].map(
    (input) => newTransaction.parse(input).id,
  );
  assert.equal(new Set(ids).size, 3);
  for (const id of ids) assert.match(id, /^[0-9a-f-]{36}$/);
});

test("tells the AI what a transaction needs", async () => {
  const schema = await asSchema(newTransaction).jsonSchema;
  assert.deepEqual(schema.required, [
    "type",
    "amount",
    "category",
    "note",
    "occurredOn",
  ]);
  assert.doesNotMatch(JSON.stringify(schema), /"(pattern|format|id)"/);
});
