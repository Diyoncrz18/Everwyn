import assert from "node:assert/strict";
import { test } from "node:test";

import {
  type Invoice,
  invoiceState,
  invoiceStateLabel,
  invoiceSummary,
  invoiceTotals,
  nextInvoiceNumber,
  parseItems,
} from "./invoices.ts";

const today = "2027-01-20";

test("totals take off the discount, then add the tax", () => {
  const items = [
    { description: "Desain antarmuka", quantity: 2, unit_price: 1_500_000 },
    { description: "Hosting setahun", quantity: 1, unit_price: 750_000 },
  ];
  assert.deepEqual(invoiceTotals(items, 250_000, 11), {
    subtotal: 3_750_000,
    tax: 385_000,
    total: 3_885_000,
  });
});

test("tax is rounded to whole rupiah, halves going up, like the database", () => {
  const items = [{ description: "Jasa", quantity: 1, unit_price: 1_234_550 }];
  assert.equal(invoiceTotals(items, 0, 11).total, 1_370_351);
});

test("an invoice of one free item totals 0", () => {
  const items = [{ description: "Gratis", quantity: 3, unit_price: 0 }];
  assert.deepEqual(invoiceTotals(items, 0, 11), {
    subtotal: 0,
    tax: 0,
    total: 0,
  });
});

test("a draft stays a draft after its due date", () => {
  assert.equal(
    invoiceState({ status: "draft", due_on: "2027-01-01" }, today),
    "draft",
  );
});

test("a sent invoice is overdue only after its due date", () => {
  assert.equal(invoiceState({ status: "sent", due_on: today }, today), "sent");
  assert.equal(
    invoiceState({ status: "sent", due_on: "2027-01-19" }, today),
    "overdue",
  );
});

test("a paid invoice stays paid", () => {
  assert.equal(
    invoiceState({ status: "paid", due_on: "2027-01-01" }, today),
    "paid",
  );
});

test("the first number of a year ends in 001", () => {
  assert.equal(nextInvoiceNumber([], 2026), "INV-2026-001");
});

test("the next number follows the year's highest, ignoring others", () => {
  assert.equal(
    nextInvoiceNumber(
      ["INV-2026-001", "INV-2026-007", "INV-2025-012", "Lain"],
      2026,
    ),
    "INV-2026-008",
  );
});

test("numbers grow past three digits", () => {
  assert.equal(nextInvoiceNumber(["INV-2026-999"], 2026), "INV-2026-1000");
});

/** A form with one row per [description, quantity, unit_price]. */
function form(rows: [string, string, string][]) {
  const data = new FormData();
  for (const [description, quantity, price] of rows) {
    data.append("description", description);
    data.append("quantity", quantity);
    data.append("unit_price", price);
  }
  return data;
}

test("parseItems skips rows without a description and a price, even in the middle", () => {
  assert.deepEqual(
    parseItems(
      form([
        ["  Desain  ", "2", "1500000"],
        ["", "1", ""],
        ["Hosting", "1", "0"],
        ["", "1", ""],
      ]),
    ),
    [
      { description: "Desain", quantity: 2, unit_price: 1_500_000 },
      { description: "Hosting", quantity: 1, unit_price: 0 },
    ],
  );
});

test("parseItems needs at least one item", () => {
  assert.equal(parseItems(form([])), "Isi paling sedikit satu item.");
  assert.equal(
    parseItems(form([["", "1", ""]])),
    "Isi paling sedikit satu item.",
  );
});

test("parseItems takes at most 50 items", () => {
  const rows = Array.from({ length: 51 }, (): [string, string, string] => [
    "Jasa",
    "1",
    "1000",
  ]);
  assert.equal(parseItems(form(rows)), "Paling banyak 50 item.");
  assert.equal((parseItems(form(rows.slice(1))) as unknown[]).length, 50);
});

test("parseItems needs a description when a price is filled", () => {
  assert.equal(
    parseItems(form([["  ", "1", "1000"]])),
    "Deskripsi item wajib diisi.",
  );
});

test("parseItems refuses descriptions over 200 characters", () => {
  assert.equal(
    parseItems(form([["x".repeat(201), "1", "1000"]])),
    "Deskripsi item paling panjang 200 karakter.",
  );
  assert.ok(Array.isArray(parseItems(form([["x".repeat(200), "1", "1000"]]))));
});

test("parseItems needs a whole quantity from 1 to 9999", () => {
  for (const quantity of ["0", "1,5", "10000", "", "-1"])
    assert.equal(
      parseItems(form([["Jasa", quantity, "1000"]])),
      "Jumlah item berupa angka bulat 1 sampai 9999.",
      quantity,
    );
  assert.ok(Array.isArray(parseItems(form([["Jasa", "9999", "1000"]]))));
});

test("parseItems needs a plain price without dots", () => {
  for (const price of ["1.500.000", "-1", "1e6"])
    assert.equal(
      parseItems(form([["Jasa", "1", price]])),
      "Harga item diisi angka biasa tanpa titik, misalnya 1500000.",
      price,
    );
});

type Row = Pick<Invoice, "status" | "due_on" | "paid_on" | "total">;
const row = (changes: Partial<Row>): Row => ({
  status: "sent",
  due_on: "2027-02-01",
  paid_on: null,
  total: 1_000_000,
  ...changes,
});

test("an empty list sums to zero", () => {
  assert.deepEqual(invoiceSummary([], today), {
    unpaid: 0,
    unpaidCount: 0,
    overdueCount: 0,
    paidThisMonth: 0,
    paidThisMonthCount: 0,
    drafts: 0,
  });
});

test("the summary counts sent invoices as unpaid, overdue ones too, and drafts apart", () => {
  assert.deepEqual(
    invoiceSummary(
      [
        row({ total: 3_500_000, due_on: "2027-01-14" }),
        row({ total: 1_000_000 }),
        row({ status: "draft", total: 8_880_000, due_on: "2027-01-01" }),
        row({ status: "paid", total: 4_995_000, paid_on: "2027-01-17" }),
        row({ status: "paid", total: 2_000_000, paid_on: "2026-12-31" }),
      ],
      today,
    ),
    {
      unpaid: 4_500_000,
      unpaidCount: 2,
      overdueCount: 1,
      paidThisMonth: 4_995_000,
      paidThisMonthCount: 1,
      drafts: 1,
    },
  );
});

test("the state label tells drafts and sent invoices when they fall due", () => {
  assert.equal(
    invoiceStateLabel(
      { status: "draft", due_on: "2027-02-03", paid_on: null },
      today,
    ),
    "Draf, jatuh tempo dalam 14 hari",
  );
  assert.equal(
    invoiceStateLabel({ status: "sent", due_on: today, paid_on: null }, today),
    "Terkirim, jatuh tempo hari ini",
  );
});

test("the state label counts the days an invoice is overdue", () => {
  assert.equal(
    invoiceStateLabel(
      { status: "sent", due_on: "2027-01-14", paid_on: null },
      today,
    ),
    "Lewat jatuh tempo 6 hari",
  );
});

test("the state label gives the day paid, with the year only when it differs", () => {
  assert.equal(
    invoiceStateLabel(
      { status: "paid", due_on: "2027-01-01", paid_on: "2027-01-17" },
      today,
    ),
    "Lunas, dibayar 17 Jan",
  );
  assert.equal(
    invoiceStateLabel(
      { status: "paid", due_on: "2026-12-01", paid_on: "2026-12-31" },
      today,
    ),
    "Lunas, dibayar 31 Des 2026",
  );
});
