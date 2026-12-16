import assert from "node:assert/strict";
import { test } from "node:test";

import { asSchema } from "ai";

import { period } from "./ai-tools.ts";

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
