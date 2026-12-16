import assert from "node:assert/strict";
import { test } from "node:test";

import { displayName, initials, passwordProblem } from "./profile.ts";

test("shows the trimmed name, or the start of the email without one", () => {
  assert.equal(
    displayName({ full_name: "  Raka Pratama " }, "raka@example.com"),
    "Raka Pratama",
  );
  for (const missing of [undefined, null, "", "   ", 42])
    assert.equal(
      displayName({ full_name: missing }, "raka@example.com"),
      "raka",
    );
  assert.equal(displayName(undefined, "raka@example.com"), "raka");
});

test("prefers the name set in Everwyn, which a Google login does not replace", () => {
  const google = { full_name: "Raka Pratama", name: "Raka Pratama" };
  assert.equal(
    displayName({ ...google, display_name: "Raka" }, "raka@example.com"),
    "Raka",
  );
  assert.equal(
    displayName({ ...google, display_name: " " }, "raka@example.com"),
    "Raka Pratama",
  );
});

test("takes initials from the first and last word", () => {
  assert.equal(initials("Raka Pratama"), "RP");
  assert.equal(initials("raka adi  pratama"), "RP");
  assert.equal(initials("raka"), "R");
  assert.equal(initials("😀 Raka"), "😀R");
});

test("accepts a new password of 8 characters that was repeated exactly", () => {
  assert.equal(
    passwordProblem("lama-1234", "pendek7", "pendek7"),
    "Password baru minimal 8 karakter.",
  );
  assert.equal(
    passwordProblem("lama-1234", "baru-1234", "baru-123"),
    "Ulangi password baru dengan sama persis.",
  );
  assert.equal(
    passwordProblem("lama-1234", "lama-1234", "lama-1234"),
    "Password baru harus berbeda dari yang lama.",
  );
  assert.equal(passwordProblem("lama-1234", "baru-1234", "baru-1234"), null);
  // Spaces count, because the login page does not trim them either.
  assert.equal(
    passwordProblem("lama-1234", "baru-1234 ", "baru-1234"),
    "Ulangi password baru dengan sama persis.",
  );
});
