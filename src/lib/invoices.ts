import type { Tables } from "./database.types.ts";

/** Same shape as the database's check on invoices.items. */
export type InvoiceItem = {
  description: string;
  quantity: number;
  unit_price: number;
};

/**
 * The database computes subtotal and total, and its check on items means they
 * are never null, though the generated types allow it.
 */
export type Invoice = Pick<
  Tables<"invoices">,
  | "id"
  | "client_id"
  | "project_id"
  | "number"
  | "issued_on"
  | "due_on"
  | "discount"
  | "tax_rate"
  | "notes"
  | "status"
  | "paid_on"
> & { items: InvoiceItem[]; subtotal: number; total: number };

/** "overdue" is never stored: it is a sent invoice past its due date. */
export type InvoiceState = "draft" | "sent" | "overdue" | "paid";

/** Same limit as the database's numeric(14, 2) total. */
export const MAX_TOTAL = 999_999_999_999;

export function invoiceState(
  invoice: Pick<Invoice, "status" | "due_on">,
  today: string,
): InvoiceState {
  if (invoice.status === "paid") return "paid";
  if (invoice.status !== "sent") return "draft";
  return invoice.due_on < today ? "overdue" : "sent";
}

/**
 * Same sums as the database's invoice_total: tax is a whole percent of the
 * subtotal after the discount, rounded to whole rupiah with halves going up.
 * Whole numbers throughout, so the rounding matches to the rupiah.
 */
export function invoiceTotals(
  items: InvoiceItem[],
  discount: number,
  taxRate: number,
) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unit_price,
    0,
  );
  const base = subtotal - discount;
  const tax = Math.floor((base * taxRate + 50) / 100);
  return { subtotal, tax, total: base + tax };
}

/** "INV-2026-008" after the year's highest, "INV-2026-001" for its first. */
export function nextInvoiceNumber(numbers: string[], year: number) {
  const pattern = new RegExp(`^INV-${year}-(\\d+)$`);
  const last = Math.max(
    0,
    ...numbers.map((number) => Number(pattern.exec(number)?.[1] ?? 0)),
  );
  return `INV-${year}-${String(last + 1).padStart(3, "0")}`;
}

/**
 * Reads the form's item rows, which come as same-length lists of fields.
 * A row with neither a description nor a price is an empty row and skipped.
 */
export function parseItems(form: FormData): InvoiceItem[] | string {
  const [descriptions, quantities, prices] = [
    "description",
    "quantity",
    "unit_price",
  ].map((name) => form.getAll(name).map((value) => String(value).trim()));
  const items: InvoiceItem[] = [];
  for (const [index, description] of descriptions.entries()) {
    const quantity = quantities[index] ?? "";
    const price = prices[index] ?? "";
    if (!description && !price) continue;
    if (!description) return "Deskripsi item wajib diisi.";
    if (description.length > 200)
      return "Deskripsi item paling panjang 200 karakter.";
    if (!/^\d{1,4}$/.test(quantity) || Number(quantity) < 1)
      return "Jumlah item berupa angka bulat 1 sampai 9999.";
    if (!/^\d{1,12}$/.test(price))
      return "Harga item diisi angka biasa tanpa titik, misalnya 1500000.";
    items.push({
      description,
      quantity: Number(quantity),
      unit_price: Number(price),
    });
  }
  if (!items.length) return "Isi paling sedikit satu item.";
  if (items.length > 50) return "Paling banyak 50 item.";
  return items;
}

const sum = (rows: { total: number }[]) =>
  rows.reduce((total, row) => total + row.total, 0);

/** Drafts are not owed yet, so they only count apart. */
export function invoiceSummary(
  invoices: Pick<Invoice, "status" | "due_on" | "paid_on" | "total">[],
  today: string,
) {
  const sent = invoices.filter((invoice) => invoice.status === "sent");
  const month = today.slice(0, 7);
  const paid = invoices.filter(
    (invoice) =>
      invoice.status === "paid" && invoice.paid_on?.slice(0, 7) === month,
  );
  return {
    unpaid: sum(sent),
    unpaidCount: sent.length,
    overdueCount: sent.filter((invoice) => invoice.due_on < today).length,
    paidThisMonth: sum(paid),
    paidThisMonthCount: paid.length,
    drafts: invoices.filter((invoice) => invoice.status === "draft").length,
  };
}
