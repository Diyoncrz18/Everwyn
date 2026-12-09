import assert from "node:assert/strict";
import { test } from "node:test";

import { parseRepo } from "./github.ts";

test("reads the repository from every common form", () => {
  for (const value of [
    "vercel/next.js",
    "github.com/vercel/next.js",
    "https://github.com/vercel/next.js",
    "https://www.github.com/vercel/next.js/",
    "https://github.com/vercel/next.js.git",
    "https://github.com/vercel/next.js/tree/canary?tab=readme",
    "git@github.com:vercel/next.js.git",
  ])
    assert.equal(parseRepo(value), "vercel/next.js", value);
});

test("rejects anything that is not a GitHub repository", () => {
  for (const value of [
    "next.js",
    "https://github.com/vercel",
    "https://gitlab.com/vercel/next.js",
    "https://evil.test/github.com/vercel/next.js",
    "javascript:alert(1)//github.com/a/b",
  ])
    assert.equal(parseRepo(value), null, value);
});
