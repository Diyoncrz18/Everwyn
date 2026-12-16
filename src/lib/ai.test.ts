import assert from "node:assert/strict";
import { test } from "node:test";

import {
  describeTransaction,
  errorMessage,
  guardReply,
  parseBaseUrl,
  parseChat,
} from "./ai.ts";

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
  const long = [...Array(22).fill([user, assistant]).flat(), user];
  assert.deepEqual(parseChat({ messages: long })?.[0], user);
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

test("tells the AI what happened to a transaction it prepared", () => {
  const lunch = {
    type: "expense" as const,
    amount: 50_000,
    category: "Makan",
    note: "makan siang",
    occurredOn: "2026-12-16",
  };
  const describe = (...args: Parameters<typeof describeTransaction>) =>
    describeTransaction(...args).replace(/\s/g, " ");

  assert.equal(
    describe(lunch, "saved"),
    '[Kartu transaksi, sudah disimpan: pengeluaran Rp 50.000, kategori "Makan", catatan "makan siang", tanggal 2026-12-16]',
  );
  assert.equal(
    describe({ ...lunch, type: "income", category: "", note: "" }, "cancelled"),
    "[Kartu transaksi, dibatalkan: pemasukan Rp 50.000, tanggal 2026-12-16]",
  );
  for (const status of [undefined, "busy", "failed"] as const)
    assert.match(
      describe(lunch, status),
      /^\[Kartu transaksi, belum disimpan:/,
    );
});

/** A server that never closes the connection, and repeats its last part forever. */
const endless = (...parts: string[]) => {
  let sent = 0;
  let closed = false;
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      await new Promise((resolve) => setTimeout(resolve));
      const part = parts[Math.min(sent++, parts.length - 1)];
      controller.enqueue(new TextEncoder().encode(part));
    },
    cancel: () => void (closed = true),
  });
  return {
    text: new Response(body.pipeThrough(guardReply(1_000_000))).text(),
    async isClosed() {
      // The end of the text arrives just before the connection closes.
      await new Promise((resolve) => setTimeout(resolve, 20));
      return closed;
    },
  };
};

test("closes the connection at [DONE], however the bytes are split", async () => {
  for (const done of [
    ["data: [DONE]\n\n"],
    ["da", "ta:", " [DO", "NE]"],
    ["data:[DONE]"],
  ]) {
    const reply = endless('data: {"a":"☕"}\r\n\r\n', ...done, ": ping\n\n");
    assert.match(await reply.text, /^data: \{"a":"☕"\}\s+data: ?\[DONE\]\s*$/);
    assert.equal(await reply.isClosed(), true);
  }
});

test("does not mistake the answer's own text for the end", async () => {
  const text = `data: {"content":"${"x".repeat(50)}data: [DONE]"}\n\nlagi`;
  const body = new Response(text).body!.pipeThrough(guardReply(1_000_000));
  assert.equal(await new Response(body).text(), text);
});

test("does not collect an endless reply", async () => {
  const reply = endless("x".repeat(300_000));
  await assert.rejects(reply.text, { message: "Jawaban AI terlalu panjang." });
  assert.equal(await reply.isClosed(), true);
});
