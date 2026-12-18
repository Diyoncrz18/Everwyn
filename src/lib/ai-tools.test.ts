import assert from "node:assert/strict";
import { test } from "node:test";

import { asSchema } from "ai";

import { createTools, newMeeting, newTransaction, period } from "./ai-tools.ts";
import { addDays } from "./dates.ts";
import { toDateString } from "./format.ts";

const accepts = (from: string, to: string) =>
  period.safeParse({ from, to }).success;

test("accepts real dates of at most one year", () => {
  assert.equal(accepts("2026-12-01", "2026-12-31"), true);
  assert.equal(accepts("2026-12-16", "2026-12-16"), true);
  assert.equal(accepts("2024-01-01", "2024-12-31"), true);
  assert.equal(accepts("2026-12-16", "2026-12-01"), false);
  assert.equal(accepts("2020-01-01", "2026-12-31"), false);
  for (const wrong of ["", "2026-02-31", "2026-13-01", "kemarin", "2026-1-1"]) {
    assert.equal(accepts(wrong, "2026-12-31"), false, wrong);
    assert.equal(accepts("2026-12-01", wrong), false, wrong);
  }
});

test("tells the AI which dates it may ask for", async () => {
  const schema = await asSchema(period).jsonSchema;
  assert.deepEqual(schema.required, ["from", "to"]);
  // Some providers refuse a schema with patterns or formats.
  assert.doesNotMatch(JSON.stringify(schema), /"(pattern|format)"/);
});

const today = toDateString(new Date());
const lunch = {
  type: "expense",
  amount: 50_000,
  category: "Makan",
  note: "makan siang",
  occurred_on: today,
};

test("prepares only transactions that the form would also accept", () => {
  for (const right of [
    {},
    { type: "income", amount: 5_000_000, occurred_on: addDays(today, -1) },
    { category: "", note: "" },
    { amount: 999_999_999_999 },
  ])
    assert.equal(
      newTransaction.safeParse({ ...lunch, ...right }).success,
      true,
      JSON.stringify(right),
    );
  for (const wrong of [
    { type: "transfer" },
    { amount: 0 },
    { amount: -50_000 },
    { amount: 0.001 },
    { amount: 1_000_000_000_000 },
    { amount: undefined },
    { category: "x".repeat(61) },
    { note: "x".repeat(201) },
    { occurred_on: "kemarin" },
    { occurred_on: addDays(today, 1) },
  ])
    assert.equal(
      newTransaction.safeParse({ ...lunch, ...wrong }).success,
      false,
      JSON.stringify(wrong),
    );
});

const rapat = {
  title: "Rapat tim",
  date: today,
  start: "14:00",
  end: "15:30",
  location: "",
  notes: "",
};

test("prepares only meetings that the form would also accept", () => {
  for (const right of [
    {},
    { date: addDays(today, 30), location: "https://meet.contoh.com/a" },
    { start: "00:00", end: "23:59" },
  ])
    assert.equal(
      newMeeting.safeParse({ ...rapat, ...right }).success,
      true,
      JSON.stringify(right),
    );
  for (const wrong of [
    { title: " " },
    { title: "x".repeat(121) },
    { date: addDays(today, -1) },
    { start: "" },
    { start: undefined },
    { start: "jam 2" },
    { start: "24:00" },
    { end: "14:00" },
    { end: "13:00" },
    { end: "24:30" },
    { location: "x".repeat(201) },
    { notes: "x".repeat(501) },
  ])
    assert.equal(
      newMeeting.safeParse({ ...rapat, ...wrong }).success,
      false,
      JSON.stringify(wrong),
    );
});

test("lets a meeting last one hour when nobody said when it ends", () => {
  const endOf = (start: string) =>
    newMeeting.safeParse({ ...rapat, start, end: "" }).data?.end;
  assert.equal(endOf("14:30"), "15:30");
  assert.equal(endOf("09:00"), "10:00");
  // One hour later is the next day, which the form cannot save.
  assert.equal(endOf("23:30"), undefined);
});

const tools = (boxes: { id: string; name: string }[] | null) =>
  createTools({
    from: () => ({
      select: async () => ({ data: boxes, error: boxes ? null : {} }),
    }),
  } as never);
const boxes = [
  { id: "id-ide", name: "Ide" },
  { id: "id-kerja", name: "Kerja" },
  { id: "id-sama-1", name: "Sama" },
  { id: "id-sama-2", name: "sama" },
];
const note = { content: "Beli kopi\nDan gula", title: "", tags: "", box: "" };

/** The card without its random id, or the reason there is none. */
async function prepareNote(input: object, from: typeof boxes | null = boxes) {
  const result = await asSchema(tools(from).addNote.inputSchema).validate!({
    ...note,
    ...input,
  });
  return result.success ? { ...result.value, id: "" } : result.error.message;
}
const noteCard = { ...note, box_id: "", color: "gray", id: "" };

test("puts a note only in a box that exists", async () => {
  assert.deepEqual(await prepareNote({}), noteCard);
  assert.deepEqual(await prepareNote({ box: " ide " }), {
    ...noteCard,
    box: "Ide",
    box_id: "id-ide",
  });
  for (const [box, from] of [
    ["Rahasia", boxes],
    ["Sama", boxes],
    ["Ide", []],
    ["Ide", null],
  ] as const)
    assert.equal(
      typeof (await prepareNote({ box }, from && [...from])),
      "string",
      box,
    );
  // The AI needs the names to tell the user what there is.
  assert.match(String(await prepareNote({ box: "Rahasia" })), /Ide.*Kerja/);
});

test("checks the other parts of a note like the form", async () => {
  assert.deepEqual(await prepareNote({ tags: "#Kopi, belanja,kopi" }), {
    ...noteCard,
    tags: "kopi, belanja",
  });
  for (const wrong of [
    { content: " " },
    { title: "x".repeat(121) },
    { tags: "x".repeat(201) },
  ])
    assert.equal(
      typeof (await prepareNote(wrong)),
      "string",
      JSON.stringify(wrong),
    );
});

test("gives every card its own row id, and never one from the AI", async () => {
  const { addTransaction, addMeeting, addNote } = tools(boxes);
  const ids = [];
  for (const [{ inputSchema }, input] of [
    [addTransaction, lunch],
    [addMeeting, rapat],
    [addNote, note],
  ] as const)
    for (const id of [undefined, "milik-ai"]) {
      const result = await asSchema<{ id: string }>(inputSchema).validate!({
        ...input,
        id,
      });
      assert.ok(result.success);
      assert.match(result.value.id, /^[0-9a-f-]{36}$/);
      ids.push(result.value.id);
    }
  assert.equal(new Set(ids).size, 6);
});

test("tells the AI what every card needs", async () => {
  const { addTransaction, addMeeting, addNote } = tools([]);
  for (const [{ inputSchema }, required] of [
    [addTransaction, "type amount category note occurred_on"],
    [addMeeting, "title date start end location notes"],
    [addNote, "content title tags box"],
  ] as const) {
    const schema = await asSchema<unknown>(inputSchema).jsonSchema;
    assert.deepEqual(schema.required, required.split(" "));
    // Some providers refuse a schema with patterns or formats.
    assert.doesNotMatch(JSON.stringify(schema), /"(pattern|format|id)"/);
  }
});

const asset = (fields: object) => ({
  id: "1",
  name: "Laptop",
  category: "electronics",
  status: "owned",
  purchased_on: null,
  purchase_price: null,
  current_value: null,
  warranty_until: null,
  location: null,
  notes: null,
  ...fields,
});

/** What readAssets gives the AI when the database returns these rows. */
async function readAssets(data: object[] | null) {
  const { readAssets } = createTools({
    from: (table: string) => {
      assert.equal(table, "assets");
      return {
        select: () => ({
          order: async () => ({
            data,
            error: data ? null : { message: "tidak terbaca" },
          }),
        }),
      };
    },
  } as never);
  return (await readAssets.execute!(
    {},
    { toolCallId: "1", messages: [], context: {} },
  )) as {
    assets: { name: string }[];
    summary: object;
  };
}

test("reads every asset, owned ones first, with totals of the owned ones", async () => {
  const { assets, summary } = await readAssets([
    asset({ name: "Ponsel lama", status: "sold", purchase_price: 6_500_000 }),
    asset({
      name: "Laptop",
      purchase_price: 18_000_000,
      current_value: 13_000_000,
    }),
    asset({ name: "Cincin", status: "gone", current_value: 3_000_000 }),
    asset({ name: "Motor", purchase_price: 24_500_000 }),
    asset({ name: "Kursi" }),
  ]);
  assert.deepEqual(
    assets.map(({ name }) => name),
    ["Laptop", "Motor", "Kursi", "Ponsel lama", "Cincin"],
  );
  assert.deepEqual(summary, {
    count: 3,
    value: 37_500_000,
    cost: 42_500_000,
    gain: -5_000_000,
    unvalued: 1,
  });
  assert.deepEqual(
    assets[0],
    asset({
      name: "Laptop",
      purchase_price: 18_000_000,
      current_value: 13_000_000,
    }),
  );
});

test("says when the assets cannot be read", async () => {
  await assert.rejects(readAssets(null), /tidak terbaca/);
});
