import assert from "node:assert/strict";
import { test } from "node:test";

import { errorMessage, parseBaseUrl, parseChat, readReply } from "./ai.ts";

test("cleans up the API address and adds the missing /v1", () => {
  for (const value of [
    "http://localhost:20128",
    " http://localhost:20128/v1/ ",
    "http://localhost:20128/v1/chat/completions",
    "http://localhost:20128/v1/models",
  ])
    assert.equal(parseBaseUrl(value, true), "http://localhost:20128/v1");
  assert.equal(
    parseBaseUrl("https://contoh.com/router/v1", false),
    "https://contoh.com/router/v1",
  );
});

test("refuses plain http when it is not allowed, and unsafe addresses", () => {
  assert.equal(parseBaseUrl("http://localhost:20128/v1", false), null);
  for (const value of [
    "",
    "localhost:20128",
    "ftp://contoh.com/v1",
    "https://nama:sandi@contoh.com/v1",
    "https://contoh.com/v1?key=1",
    "https://contoh.com/v1#x",
  ])
    assert.equal(parseBaseUrl(value, true), null, value);
});

test("explains errors in both shapes 9router uses", () => {
  assert.equal(
    errorMessage(401, '{"error":"API key required for remote API access"}'),
    "Kunci API belum diisi atau salah.",
  );
  assert.equal(
    errorMessage(
      404,
      '{"error":{"message":"No active credentials for provider: openai"}}',
    ),
    "9router: No active credentials for provider: openai",
  );
  assert.equal(
    errorMessage(404, "<!DOCTYPE html><html></html>"),
    "Alamat API salah. Biasanya diakhiri /v1.",
  );
  assert.equal(errorMessage(502, ""), "9router menjawab galat 502.");
});

test("accepts only a chat that ends with a question from the user", () => {
  const user = { role: "user", content: "Hai" };
  const assistant = { role: "assistant", content: "Halo" };
  assert.deepEqual(parseChat({ messages: [user, assistant, user] }), [
    user,
    assistant,
    user,
  ]);
  assert.equal(parseChat({ messages: Array(45).fill(user) })?.length, 20);
  for (const body of [
    null,
    {},
    { messages: [] },
    { messages: [user, assistant] },
    { messages: [{ role: "system", content: "x" }, user] },
    { messages: [{ role: "user", content: "  " }] },
    { messages: [{ role: "user", content: "x".repeat(4001) }] },
    { messages: [null] },
  ])
    assert.equal(parseChat(body), null);
});

/** Sends the bytes in pieces of the given size, as a slow network would. */
const stream = (text: string, size: number) => {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < bytes.length; i += size)
        controller.enqueue(bytes.slice(i, i + size));
      controller.close();
    },
  });
};
const replyOf = (text: string, size: number) =>
  Array.fromAsync(readReply(stream(text, size)));

test("reads the answer, however the bytes are split", async () => {
  const text = [
    ": ping",
    'data: {"choices":[{"delta":{"role":"assistant"}}]}',
    'data: {"choices":[{"delta":{"reasoning_content":"hmm"}}]}',
    'data: {"choices":[{"delta":{"content":"Halo "}}]}\r',
    'data:{"choices":[{"delta":{"content":"café ☕"}}]}',
    'data: {"choices":[],"usage":{"total_tokens":3}}',
    "data: [DONE]",
  ].join("\n\n");
  for (const size of [1, 7, 4096])
    assert.equal((await replyOf(text, size)).join(""), "Halo café ☕");
});

test("keeps an unfinished last line and reports an error midway", async () => {
  const last = 'data: {"choices":[{"delta":{"content":"ok"}}]}';
  assert.deepEqual(await replyOf(last, 5), ["ok"]);
  await assert.rejects(
    replyOf(`${last}\n\ndata: {"error":{"message":"Kuota habis"}}\n\n`, 9),
    { message: "9router: Kuota habis" },
  );
});
