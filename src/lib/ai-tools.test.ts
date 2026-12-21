import assert from "node:assert/strict";
import { test } from "node:test";

import { asSchema } from "ai";
import type { z } from "zod";

import { createTools, newMeeting, newTransaction, period } from "./ai-tools.ts";
import { addDays, addMonths } from "./dates.ts";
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

/** What readBudgets gives the AI, and the dates it asked spending for. */
async function readBudgets(
  month: string | null,
  budgets: object[] | null,
  spending: object[] = [],
) {
  const asked: unknown[] = [];
  const { readBudgets } = createTools({
    from: (table: string) => {
      assert.equal(table, "budgets");
      return {
        select: () => ({
          order: async () => ({
            data: budgets,
            error: budgets ? null : { message: "tidak terbaca" },
          }),
        }),
      };
    },
    rpc: async (name: string, args: unknown) => {
      assert.equal(name, "expense_by_category");
      asked.push(args);
      return { data: spending, error: null };
    },
  } as never);
  const result = (await readBudgets.execute!(
    { month },
    { toolCallId: "1", messages: [], context: {} },
  )) as {
    month: string;
    rows: { category: string; spent: number; status: string }[];
    unbudgeted: object[];
    summary: object;
  };
  return { ...result, asked };
}

test("reads the budgets of a month with what was spent", async () => {
  const { month, rows, unbudgeted, summary, asked } = await readBudgets(
    "2026-02",
    [
      { id: "1", category: "Makan", amount: 2_000_000 },
      { id: "2", category: "Belanja", amount: 600_000 },
    ],
    [
      { category: "Belanja", total: 760_000 },
      { category: "makan", total: 1_000_000 },
      { category: "Sewa", total: 1_800_000 },
    ],
  );
  assert.equal(month, "2026-02");
  assert.deepEqual(asked, [{ from_date: "2026-02-01", to_date: "2026-02-28" }]);
  assert.deepEqual(
    rows.map(({ category, spent, status }) => [category, spent, status]),
    [
      ["Belanja", 760_000, "over"],
      ["Makan", 1_000_000, "safe"],
    ],
  );
  assert.deepEqual(unbudgeted, [{ category: "Sewa", total: 1_800_000 }]);
  assert.deepEqual(summary, {
    count: 2,
    amount: 2_600_000,
    spent: 1_760_000,
    left: 840_000,
  });
});

test("reads this month when the month is empty, wrong, or still to come", async () => {
  const thisMonth = toDateString(new Date()).slice(0, 7);
  for (const month of ["", null, "Februari", "2099-01"])
    assert.equal(
      (await readBudgets(month, [])).month,
      thisMonth,
      String(month),
    );
});

test("says when the budgets cannot be read", async () => {
  await assert.rejects(readBudgets("", null), /tidak terbaca/);
});

test("lets the AI leave out the month or send null for it", () => {
  const schema = createTools({} as never).readBudgets.inputSchema as z.ZodType;
  for (const input of [{}, { month: null }, { month: "2026-02" }])
    assert.equal(schema.safeParse(input).success, true, JSON.stringify(input));
});

/** What readBills gives the AI, and the dates it asked payments for. */
async function readBills(bills: object[] | null, payments: object[] = []) {
  const asked: unknown[] = [];
  const { readBills } = createTools({
    from: (table: string) =>
      table === "bills"
        ? {
            select: () => ({
              order: async () => ({
                data: bills,
                error: bills ? null : { message: "tidak terbaca" },
              }),
            }),
          }
        : {
            select: () => ({
              not: (column: string) => ({
                gte: (_: string, from: string) => ({
                  lt: async (__: string, to: string) => {
                    asked.push({ table, column, from, to });
                    return { data: payments, error: null };
                  },
                }),
              }),
            }),
          },
  } as never);
  const result = (await readBills.execute!(
    {},
    { toolCallId: "1", messages: [], context: {} },
  )) as {
    today: string;
    bills: { name: string; status: string; repeat_label: string }[];
    summary: { unpaid: number; paid: number; lateCount: number };
  };
  return { ...result, asked };
}

const bill = (name: string, next_due_on: string, fields: object = {}) => ({
  id: name,
  name,
  amount: 100_000,
  category: "Tagihan",
  repeat: "monthly",
  due_day: Number(next_due_on.slice(8)),
  next_due_on,
  active: true,
  notes: null,
  ...fields,
});

test("reads the bills, active ones first by due date, with their status", async () => {
  const {
    today: read,
    bills,
    summary,
    asked,
  } = await readBills(
    [
      bill("Gym", addDays(today, -40), { active: false }),
      bill("Internet", addDays(today, -2)),
      bill("Listrik", addDays(today, 3)),
      bill("Domain", addDays(today, 60), { repeat: "yearly" }),
    ],
    [{ amount: 55_000 }],
  );
  assert.equal(read, today);
  assert.deepEqual(
    bills.map(({ name, status }) => [name, status]),
    [
      ["Internet", "late"],
      ["Listrik", "soon"],
      ["Domain", "later"],
      ["Gym", "stopped"],
    ],
  );
  assert.match(bills[2].repeat_label, /^Tahunan, tiap /);
  assert.equal(summary.paid, 55_000);
  assert.equal(summary.lateCount, 1);
  const month = today.slice(0, 7);
  assert.deepEqual(asked, [
    {
      table: "transactions",
      column: "bill_id",
      from: `${month}-01`,
      to: `${addMonths(month, 1)}-01`,
    },
  ]);
});

test("says when the bills cannot be read", async () => {
  await assert.rejects(readBills(null), /tidak terbaca/);
});

/** What readDebts gives the AI. */
async function readDebts(debts: object[] | null, payments: object[] = []) {
  const { readDebts } = createTools({
    from: () => ({
      select: () => ({
        order: () => ({
          order: async () => ({
            data: debts?.map((debt) => ({
              ...debt,
              debt_payments: payments.filter(
                (row) =>
                  "debt_id" in row && row.debt_id === ("id" in debt && debt.id),
              ),
            })),
            error: debts ? null : { message: "tidak terbaca" },
          }),
        }),
      }),
    }),
  } as never);
  return (await readDebts.execute!(
    {},
    { toolCallId: "1", messages: [], context: {} },
  )) as {
    today: string;
    debts: { person: string; status: string; paid: number; left: number }[];
    summary: { payable: number; receivable: number; net: number };
  };
}

const debt = (person: string, fields: object = {}) => ({
  id: person,
  kind: "payable",
  person,
  amount: 1_000_000,
  started_on: addDays(today, -30),
  due_on: null,
  notes: null,
  ...fields,
});

test("reads the debts, unpaid ones first by due date, with what is left", async () => {
  const {
    today: read,
    debts,
    summary,
  } = await readDebts(
    [
      debt("Andi"),
      debt("Budi", { due_on: addDays(today, -10) }),
      debt("Dimas", { kind: "receivable", due_on: addDays(today, -4) }),
      debt("Koperasi", { due_on: addDays(today, 5), amount: 5_000_000 }),
    ],
    [
      {
        id: "1",
        debt_id: "Budi",
        amount: 1_000_000,
        paid_on: today,
        note: null,
      },
      {
        id: "2",
        debt_id: "Koperasi",
        amount: 2_000_000,
        paid_on: today,
        note: null,
      },
    ],
  );
  assert.equal(read, today);
  assert.deepEqual(
    debts.map(({ person, status, paid, left }) => [person, status, paid, left]),
    [
      ["Dimas", "late", 0, 1_000_000],
      ["Koperasi", "soon", 2_000_000, 3_000_000],
      ["Andi", "open", 0, 1_000_000],
      ["Budi", "paid", 1_000_000, 0],
    ],
  );
  assert.equal(summary.payable, 4_000_000);
  assert.equal(summary.receivable, 1_000_000);
  assert.equal(summary.net, -3_000_000);
});

test("says when the debts cannot be read", async () => {
  await assert.rejects(readDebts(null), /tidak terbaca/);
});

/** A Supabase client whose every table query answers with these rows. */
const tables = (rows: Record<string, object[] | null>) =>
  createTools({
    from: (table: string) => ({
      select: () => {
        const data = rows[table];
        const answer = Promise.resolve({
          data,
          error: data ? null : { message: "tidak terbaca" },
        });
        return Object.assign(answer, { order: () => answer });
      },
    }),
  } as never);

const call = { toolCallId: "1", messages: [], context: {} };

const budi = {
  id: "c1",
  name: "Budi Santoso",
  company: "PT Sinar Jaya",
  email: "budi@sinarjaya.test",
  phone: "+62 812-0000-1111",
  notes: null,
};
const rina = { ...budi, id: "c2", name: "Rina Wijaya", company: null };

test("reads the clients with their contacts, projects and income", async () => {
  const { readClients } = tables({
    clients: [budi, rina],
    projects: [
      { id: "p1", name: "Aplikasi kasir", status: "active", client_id: "c1" },
      { id: "p2", name: "Landing page", status: "done", client_id: "c1" },
      { id: "p3", name: "Riset", status: "active", client_id: null },
    ],
    project_totals: [
      { project_id: "p1", income: 3_000_000, expense: 500_000 },
      { project_id: "p2", income: 950_000, expense: 0 },
      { project_id: "p3", income: 7_000_000, expense: 0 },
    ],
  });
  const result = await readClients.execute!({}, call);
  assert.deepEqual(result, {
    summary: {
      clients: 2,
      withProjects: 1,
      active: 1,
      projects: 2,
      income: 3_950_000,
    },
    clients: [
      {
        ...budi,
        projects: [
          { name: "Aplikasi kasir", status: "active" },
          { name: "Landing page", status: "done" },
        ],
        income: 3_950_000,
      },
      { ...rina, projects: [], income: 0 },
    ],
  });
});

test("says when the clients cannot be read", async () => {
  const { readClients } = tables({
    clients: null,
    projects: [],
    project_totals: [],
  });
  await assert.rejects(
    async () => readClients.execute!({}, call),
    /tidak terbaca/,
  );
});

test("names the client of each project", async () => {
  const { readProjects } = tables({
    projects: [
      {
        id: "p1",
        name: "Aplikasi kasir",
        status: "active",
        start_date: null,
        due_date: null,
        client_id: "c1",
        clients: { name: "Budi Santoso" },
      },
      {
        id: "p2",
        name: "Riset",
        status: "planned",
        start_date: null,
        due_date: null,
        client_id: null,
        clients: null,
      },
    ],
    project_totals: [],
  });
  const { projects } = (await readProjects.execute!({}, call)) as {
    projects: { name: string; client: string | null }[];
  };
  assert.deepEqual(
    projects.map(({ name, client }) => [name, client]),
    [
      ["Aplikasi kasir", "Budi Santoso"],
      ["Riset", null],
    ],
  );
});

const invoice = (number: string, changes: object) => ({
  id: number,
  client_id: "c1",
  project_id: "p1",
  number,
  issued_on: addDays(today, -20),
  due_on: addDays(today, 10),
  items: [{ description: "Desain", quantity: 2, unit_price: 1_500_000 }],
  discount: 0,
  tax_rate: 0,
  notes: "Rekening BCA 123",
  status: "sent",
  paid_on: null,
  subtotal: 3_000_000,
  total: 3_000_000,
  clients: { name: "Budi Santoso" },
  projects: { name: "Aplikasi kasir" },
  ...changes,
});

test("reads the invoices, unpaid ones first by due date, with their state and totals", async () => {
  const { readInvoices } = tables({
    // In the order the database gives them: by due date.
    invoices: [
      invoice("INV-2", {
        due_on: addDays(today, -6),
        projects: null,
        project_id: null,
      }),
      invoice("INV-5", { due_on: addDays(today, 3) }),
      invoice("INV-1", { status: "paid", paid_on: addDays(today, -40) }),
      invoice("INV-3", { status: "paid", paid_on: today, total: 4_995_000 }),
      invoice("INV-4", {
        status: "draft",
        due_on: addDays(today, 14),
        clients: { name: "Toko Maju" },
      }),
    ],
  });
  const result = (await readInvoices.execute!({}, call)) as {
    today: string;
    summary: object;
    invoices: Record<string, unknown>[];
  };
  assert.equal(result.today, today);
  assert.deepEqual(
    result.invoices.map(({ number, status, client, project }) => [
      number,
      status,
      client,
      project,
    ]),
    [
      ["INV-2", "overdue", "Budi Santoso", null],
      ["INV-5", "sent", "Budi Santoso", "Aplikasi kasir"],
      ["INV-4", "draft", "Toko Maju", "Aplikasi kasir"],
      ["INV-3", "paid", "Budi Santoso", "Aplikasi kasir"],
      ["INV-1", "paid", "Budi Santoso", "Aplikasi kasir"],
    ],
  );
  assert.deepEqual(result.invoices[1], {
    id: "INV-5",
    number: "INV-5",
    client: "Budi Santoso",
    project: "Aplikasi kasir",
    issued_on: addDays(today, -20),
    due_on: addDays(today, 3),
    status: "sent",
    paid_on: null,
    items: [{ description: "Desain", quantity: 2, unit_price: 1_500_000 }],
    subtotal: 3_000_000,
    discount: 0,
    tax_rate: 0,
    total: 3_000_000,
  });
  assert.deepEqual(result.summary, {
    unpaid: 6_000_000,
    unpaidCount: 2,
    overdueCount: 1,
    paidThisMonth: 4_995_000,
    paidThisMonthCount: 1,
    drafts: 1,
  });
});

test("says when the invoices cannot be read", async () => {
  const { readInvoices } = tables({ invoices: null });
  await assert.rejects(
    async () => readInvoices.execute!({}, call),
    /tidak terbaca/,
  );
});
