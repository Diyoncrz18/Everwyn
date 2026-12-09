import assert from "node:assert/strict";
import { test } from "node:test";

import {
  layoutDay,
  monthGrid,
  moveDate,
  parseDate,
  weekOf,
} from "./calendar.ts";

test("builds whole weeks starting on Monday", () => {
  assert.deepEqual(
    [weekOf("2026-12-20")[0], weekOf("2026-12-20")[6]],
    ["2026-12-14", "2026-12-20"],
  );
  const december = monthGrid("2026-12-16");
  assert.equal(december.length, 35);
  assert.equal(december[0], "2026-11-30");
  assert.equal(december.at(-1), "2027-01-03");
  assert.equal(monthGrid("2027-02-10").length, 28);
  assert.equal(monthGrid("2026-08-01").length, 42);
});

test("moves by the size of the view and rejects impossible dates", () => {
  assert.equal(moveDate("bulan", "2026-12-31", 1), "2027-01-01");
  assert.equal(moveDate("minggu", "2026-12-28", 1), "2027-01-04");
  assert.equal(moveDate("hari", "2026-03-01", -1), "2026-02-28");
  assert.equal(parseDate("2026-02-28", "2026-12-16"), "2026-02-28");
  for (const value of ["2026-02-31", "2026-13-01", "x", undefined]) {
    assert.equal(parseDate(value, "2026-12-16"), "2026-12-16");
  }
});

test("puts overlapping events side by side and reuses free lanes", () => {
  const lanes = layoutDay([
    { from: 540, to: 660 },
    { from: 570, to: 600 },
    { from: 600, to: 630 },
    { from: 660, to: 720 },
  ]).map(({ lane, lanes }) => [lane, lanes]);
  assert.deepEqual(lanes, [
    [0, 2],
    [1, 2],
    [1, 2],
    [0, 1],
  ]);
});
