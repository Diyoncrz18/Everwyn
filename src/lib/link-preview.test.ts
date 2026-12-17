import assert from "node:assert/strict";
import { test } from "node:test";

import { parsePreview } from "./link-preview.ts";

test("reads the title, description, picture and site of a page", () => {
  const html = `<html><head>
    <title>Judul cadangan</title>
    <meta content="Video &amp; tutorial" property="og:title">
    <meta property='og:description' content='Cara &quot;cepat&quot; &#8211; mudah &#x1F600;'>
    <meta property="og:image" content="/gambar/sampul.png" />
    <meta property="og:site_name" content="YouTube">
  </head><body><meta property="og:title" content="Bukan ini"></body></html>`;
  assert.deepEqual(parsePreview(html, "https://www.youtube.com/watch?v=1"), {
    title: "Video & tutorial",
    description: 'Cara "cepat" – mudah \u{1F600}',
    image: "https://www.youtube.com/gambar/sampul.png",
    site: "YouTube",
  });
});

test("falls back to the page title and its description", () => {
  const html = `<head><TITLE>
    Dokumentasi   API
  </TITLE><meta name="description" content="Semua alat"><meta name="twitter:image" content="https://cdn.example.com/a.jpg"></head>`;
  assert.deepEqual(parsePreview(html, "https://example.com/"), {
    title: "Dokumentasi API",
    description: "Semua alat",
    image: "https://cdn.example.com/a.jpg",
  });
});

test("only keeps pictures served over https", () => {
  for (const image of [
    "http://example.com/a.png",
    "javascript:alert(1)",
    "data:image/png;base64,AAAA",
    "//",
  ])
    assert.equal(
      parsePreview(
        `<meta property="og:image" content="${image}">`,
        "https://example.com/",
      ).image,
      undefined,
      image,
    );
});

test("cuts text that is too long and drops what is empty", () => {
  const preview = parsePreview(
    `<meta property="og:title" content="${"a".repeat(500)}"><meta property="og:description" content="  ">`,
    "https://example.com/",
  );
  assert.equal(preview.title?.length, 200);
  assert.deepEqual(Object.keys(preview), ["title"]);
  assert.deepEqual(parsePreview("bukan html", "https://example.com/"), {});
});
