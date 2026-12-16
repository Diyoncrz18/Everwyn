import assert from "node:assert/strict";
import { test } from "node:test";

import { decrypt, encrypt } from "./secret.ts";

test("only opens with the same secret for the same address", () => {
  const home = "http://localhost:20128";
  const value = encrypt("sk-rahasia", "satu", home);
  assert.equal(decrypt(value, "satu", home), "sk-rahasia");
  assert.equal(decrypt(value, "dua", home), null);
  assert.equal(decrypt(value, "satu", "https://orang-lain.com"), null);
  const changed = value.replace(/^./, (c) => (c === "A" ? "B" : "A"));
  assert.equal(decrypt(changed, "satu", home), null);
  assert.equal(decrypt("", "satu", home), null);
  assert.notEqual(value, encrypt("sk-rahasia", "satu", home));
});
