import assert from "node:assert/strict";
import { test } from "node:test";

import {
  describeCard,
  errorMessage,
  guardReply,
  parseBaseUrl,
  parseChat,
  previewCard,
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

const lunch = {
  type: "tool-addTransaction" as const,
  input: {
    id: "1",
    type: "expense" as const,
    amount: 50_000,
    category: "Makan",
    note: "makan siang",
    occurred_on: "2026-12-16",
  },
};
const meeting = {
  type: "tool-addMeeting" as const,
  input: {
    id: "2",
    title: "Rapat tim",
    date: "2026-12-18",
    start: "14:00",
    end: "15:00",
    location: "Kantor",
    notes: "",
  },
};
const note = {
  type: "tool-addNote" as const,
  input: {
    id: "3",
    content: "Beli kopi\nDan gula",
    title: "",
    tags: "belanja, kopi",
    box: "Ide",
    box_id: "4",
    color: "gray",
  },
};
// Rupiah amounts contain a space that never breaks.
const plain = (text: string) => text.replaceAll("\u00a0", " ");

test("tells the AI what is on a card and what happened to it", () => {
  const describe = (...args: Parameters<typeof describeCard>) =>
    plain(describeCard(...args));

  assert.equal(
    describe({ ...lunch, output: { status: "saved" } }),
    '[Kartu transaksi, sudah disimpan: pengeluaran Rp 50.000, kategori "Makan", catatan "makan siang", tanggal 2026-12-16]',
  );
  assert.equal(
    describe({
      ...lunch,
      input: { ...lunch.input, type: "income", category: "", note: "" },
      output: { status: "cancelled" },
    }),
    "[Kartu transaksi, dibatalkan: pemasukan Rp 50.000, tanggal 2026-12-16]",
  );
  assert.equal(
    describe(meeting),
    '[Kartu meeting, belum disimpan: meeting "Rapat tim", tanggal 2026-12-18, jam 14:00 sampai 15:00, lokasi "Kantor"]',
  );
  assert.equal(
    describe(note),
    '[Kartu catatan, belum disimpan: catatan "Beli kopi", isi "Beli kopi\nDan gula", tag "belanja, kopi", kotak "Ide"]',
  );
  for (const status of ["busy", "failed"] as const)
    assert.match(
      describe({ ...lunch, output: { status } }),
      /^\[Kartu transaksi, belum disimpan:/,
    );
});

test("shows a card in the chat history in plain words", () => {
  const preview = (...args: Parameters<typeof previewCard>) =>
    plain(previewCard(...args));
  assert.equal(
    preview({ ...lunch, output: { status: "saved" } }),
    "Sudah disimpan: pengeluaran Rp 50.000",
  );
  assert.equal(preview(meeting), 'Belum disimpan: meeting "Rapat tim"');
  assert.equal(
    preview({ ...note, output: { status: "cancelled" } }),
    'Dibatalkan: catatan "Beli kopi"',
  );
  assert.equal(
    preview({ ...note, input: { ...note.input, title: "Belanja" } }),
    'Belum disimpan: catatan "Belanja"',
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
