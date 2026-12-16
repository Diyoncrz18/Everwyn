import assert from "node:assert/strict";
import { test } from "node:test";

import { displayName, initials } from "./profile.ts";

test("shows the trimmed name, or the start of the email without one", () => {
  assert.equal(
    displayName("  Raka Pratama ", "raka@example.com"),
    "Raka Pratama",
  );
  for (const missing of [undefined, null, "", "   ", 42])
    assert.equal(displayName(missing, "raka@example.com"), "raka");
});

test("takes initials from the first and last word", () => {
  assert.equal(initials("Raka Pratama"), "RP");
  assert.equal(initials("raka adi  pratama"), "RP");
  assert.equal(initials("raka"), "R");
  assert.equal(initials("😀 Raka"), "😀R");
});
