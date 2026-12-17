import assert from "node:assert/strict";
import { test } from "node:test";

import { formatAgo, linkOf, parseTags } from "./notes.ts";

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

test("says how long ago a note changed", () => {
  const today = "2026-12-18";
  assert.deepEqual(
    [
      "2026-12-18",
      "2026-12-17",
      "2026-12-15",
      "2026-12-04",
      "2026-11-10",
      "2026-07-01",
      "2025-12-01",
      "2023-01-01",
    ].map((day) => formatAgo(day, today)),
    [
      "Hari ini",
      "Kemarin",
      "3 hari yang lalu",
      "2 minggu yang lalu",
      "Bulan lalu",
      "5 bulan yang lalu",
      "Tahun lalu",
      "3 tahun yang lalu",
    ],
  );
});
