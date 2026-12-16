import assert from "node:assert/strict";
import { test } from "node:test";

import { linkOf, parseTags } from "./notes.ts";

test("treats a note as a link only when it is nothing but a web address", () => {
  assert.equal(
    linkOf(" https://example.com/a?b=1 \n")?.hostname,
    "example.com",
  );
  assert.equal(linkOf("HTTP://example.com")?.hostname, "example.com");
  for (const value of [
    "",
    "example.com",
    "Lihat https://example.com",
    "https://example.com dan https://example.org",
    "https://",
    "javascript:alert(1)",
    "data:text/html,https://example.com",
  ])
    assert.equal(linkOf(value), null, value);
});

test("splits tags and drops blanks, hashes and repeats", () => {
  assert.deepEqual(parseTags(" #UMKM, jasa ,, umkm,ide  baru "), [
    "umkm",
    "jasa",
    "ide baru",
  ]);
  assert.deepEqual(parseTags(" , # ,"), []);
});
