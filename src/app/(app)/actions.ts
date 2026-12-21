"use server";

import { revalidatePath } from "next/cache";

import { AiError, parseBaseUrl } from "@/lib/ai";
import {
  allowHttp,
  createAssistant,
  EXAMPLE_URL,
  explain,
  HTTPS_ONLY,
  keyContext,
  loadAi,
} from "@/lib/ai-server";
import { ASSET_CATEGORIES, ASSET_STATUS, parsePrice } from "@/lib/assets";
import { BILL_REPEAT, dueDayFor, isDate } from "@/lib/bills";
import { categoryKey, parseAmount } from "@/lib/budgets";
import { isEmail, isPhone } from "@/lib/clients";
import { DEBT_KIND } from "@/lib/debts";
import { formatRupiah, TIME_ZONE, toDateString } from "@/lib/format";
import { parseRepo } from "@/lib/github";
import { invoiceTotals, MAX_TOTAL, parseItems } from "@/lib/invoices";
import { parseTags } from "@/lib/notes";
import { passwordProblem } from "@/lib/profile";
import { encrypt } from "@/lib/secret";
import { createClient } from "@/lib/supabase/server";
import { UUID } from "@/lib/utils";

/** Error message for the form, or null when the row was saved. */
export type SaveResult = string | null;

const text = (form: FormData, name: string) =>
  String(form.get(name) ?? "").trim();

function finish(error: { message: string } | null): SaveResult {
  if (error) return `Gagal: ${error.message}`;
  revalidatePath("/", "layout");
  return null;
}

/** Edit forms carry the row's id, so upsert updates it. Without one it adds. */
const rowId = (form: FormData) => text(form, "id") || undefined;

export async function saveTransaction(form: FormData): Promise<SaveResult> {
  const amount = Number(text(form, "amount"));
  if (!(amount > 0)) return "Jumlah harus lebih dari 0.";

  const supabase = await createClient();
  const { error } = await supabase.from("transactions").upsert({
    id: rowId(form),
    type: text(form, "type"),
    amount,
    category: text(form, "category") || null,
    note: text(form, "note") || null,
    project_id: text(form, "project_id") || null,
    occurred_on: text(form, "occurred_on"),
  });
  return finish(error);
}

export async function deleteTransaction(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

export async function saveMeeting(form: FormData): Promise<SaveResult> {
  const title = text(form, "title");
  const start = text(form, "start");
  const end = text(form, "end");
  if (!title) return "Judul wajib diisi.";
  if (end <= start) return "Jam selesai harus setelah jam mulai.";

  // Postgres resolves the time zone name, including its offset on that date.
  const at = (time: string) => `${text(form, "date")} ${time} ${TIME_ZONE}`;
  const supabase = await createClient();
  const { error } = await supabase.from("meetings").upsert({
    id: rowId(form),
    title,
    starts_at: at(start),
    ends_at: at(end),
    location: text(form, "location") || null,
    notes: text(form, "notes") || null,
    category_id: text(form, "category_id") || null,
    project_id: text(form, "project_id") || null,
  });
  return finish(error);
}

export async function deleteMeeting(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("meetings")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

export async function saveCategory(form: FormData): Promise<SaveResult> {
  const name = text(form, "name");
  if (!name) return "Nama wajib diisi.";

  const supabase = await createClient();
  const { error } = await supabase.from("meeting_categories").upsert({
    id: rowId(form),
    name,
    color: text(form, "color"),
  });
  return finish(error);
}

export async function deleteCategory(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("meeting_categories")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

export async function saveProject(form: FormData): Promise<SaveResult> {
  const name = text(form, "name");
  const repo = text(form, "github_repo");
  const start = text(form, "start_date");
  const end = text(form, "due_date");
  const client = text(form, "client_id");
  if (!name) return "Nama wajib diisi.";
  if (repo && !parseRepo(repo))
    return "Isi repositori dengan tautan GitHub atau pemilik/nama.";
  if (start && end && end < start)
    return "Tanggal selesai tidak boleh sebelum tanggal mulai.";
  if (client && !UUID.test(client)) return "Pilih klien dari daftar.";

  const supabase = await createClient();
  const { error } = await supabase.from("projects").upsert({
    id: rowId(form),
    name,
    status: text(form, "status"),
    github_repo: parseRepo(repo),
    start_date: start || null,
    due_date: end || null,
    client_id: client || null,
  });
  // The only foreign key a user can break here is the client's.
  if (error?.code === "23503")
    return "Klien itu sudah dihapus. Muat ulang halaman.";
  return finish(error);
}

export async function deleteProject(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

export async function saveBox(form: FormData): Promise<SaveResult> {
  const name = text(form, "name");
  if (!name) return "Nama wajib diisi.";

  const supabase = await createClient();
  const { error } = await supabase.from("note_boxes").upsert({
    id: rowId(form),
    name,
    icon: text(form, "icon"),
    color: text(form, "color"),
  });
  return finish(error);
}

export async function pinBox(id: string, pinned: boolean): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("note_boxes")
    .update({ pinned })
    .eq("id", id);
  return finish(error);
}

export async function deleteBox(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("note_boxes")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

export async function saveNote(form: FormData): Promise<SaveResult> {
  const title = text(form, "title");
  const content = text(form, "content");
  if (!title && !content) return "Isi catatan atau judulnya dulu.";

  const supabase = await createClient();
  const { error } = await supabase.from("notes").upsert({
    id: rowId(form),
    box_id: text(form, "box_id") || null,
    title,
    content,
    color: text(form, "color"),
    tags: parseTags(text(form, "tags")),
    updated_at: new Date().toISOString(),
  });
  return finish(error);
}

/** Pins or archives a note, which does not count as editing it. */
export async function markNote(
  id: string,
  { pinned, archived }: { pinned?: boolean; archived?: boolean },
): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("notes")
    .update({ pinned, archived })
    .eq("id", id);
  return finish(error);
}

export async function deleteNote(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("notes")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

export async function saveAsset(form: FormData): Promise<SaveResult> {
  const name = text(form, "name");
  const category = text(form, "category");
  const status = text(form, "status") || "owned";
  const location = text(form, "location");
  const notes = text(form, "notes");
  const [purchase_price, current_value] = [
    "purchase_price",
    "current_value",
  ].map((field) => parsePrice(text(form, field)));
  if (!name) return "Nama wajib diisi.";
  if (name.length > 120) return "Nama paling panjang 120 karakter.";
  if (!Object.hasOwn(ASSET_CATEGORIES, category))
    return "Pilih kategori dari daftar.";
  if (!Object.hasOwn(ASSET_STATUS, status)) return "Pilih status dari daftar.";
  if (purchase_price === undefined || current_value === undefined)
    return "Isi harga dengan angka biasa tanpa titik, misalnya 18000000, dan tidak negatif.";
  if (location.length > 200) return "Lokasi paling panjang 200 karakter.";
  if (notes.length > 1000) return "Catatan paling panjang 1000 karakter.";

  const supabase = await createClient();
  const { error } = await supabase.from("assets").upsert({
    id: rowId(form),
    name,
    category,
    status,
    purchased_on: text(form, "purchased_on") || null,
    purchase_price,
    current_value,
    warranty_until: text(form, "warranty_until") || null,
    location: location || null,
    notes: notes || null,
    updated_at: new Date().toISOString(),
  });
  return finish(error);
}

/** Sold and lost assets stay, so their history is kept. */
export async function markAsset(
  id: string,
  status: string,
): Promise<SaveResult> {
  if (!Object.hasOwn(ASSET_STATUS, status)) return "Pilih status dari daftar.";

  const supabase = await createClient();
  const { error } = await supabase
    .from("assets")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);
  return finish(error);
}

export async function deleteAsset(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("assets")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

export async function saveBudget(form: FormData): Promise<SaveResult> {
  const category = text(form, "category");
  const amount = parseAmount(text(form, "amount"));
  if (!category) return "Kategori wajib diisi.";
  if (category.length > 60) return "Kategori paling panjang 60 karakter.";
  if (categoryKey(category) === categoryKey("Tanpa kategori"))
    return "Pengeluaran tanpa kategori tidak bisa diberi anggaran.";
  if (amount === null)
    return "Isi jumlah lebih dari 0 dengan angka biasa tanpa titik, misalnya 2000000.";

  const supabase = await createClient();
  const { error } = await supabase.from("budgets").upsert({
    id: rowId(form),
    category,
    amount,
    updated_at: new Date().toISOString(),
  });
  // The unique index matches categories ignoring case and outer spaces.
  if (error?.code === "23505") return "Anggaran untuk kategori ini sudah ada.";
  return finish(error);
}

export async function deleteBudget(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

const AMOUNT_HINT =
  "Isi jumlah lebih dari 0 dengan angka biasa tanpa titik, misalnya 350000.";

export async function saveBill(form: FormData): Promise<SaveResult> {
  const name = text(form, "name");
  const amount = parseAmount(text(form, "amount"));
  const category = text(form, "category") || "Tagihan";
  const repeat = text(form, "repeat");
  const next_due_on = text(form, "next_due_on");
  const notes = text(form, "notes");
  if (!name) return "Nama wajib diisi.";
  if (name.length > 80) return "Nama paling panjang 80 karakter.";
  if (amount === null) return AMOUNT_HINT;
  if (category.length > 60) return "Kategori paling panjang 60 karakter.";
  if (!Object.hasOwn(BILL_REPEAT, repeat))
    return "Pilih pengulangan dari daftar.";
  if (!isDate(next_due_on))
    return "Isi jatuh tempo berikutnya dengan tanggal yang ada.";
  if (notes.length > 500) return "Catatan paling panjang 500 karakter.";

  const id = rowId(form);
  const supabase = await createClient();
  const { data: saved } = id
    ? await supabase
        .from("bills")
        .select("next_due_on, due_day, repeat")
        .eq("id", id)
        .maybeSingle()
    : { data: null };
  const { error } = await supabase.from("bills").upsert({
    id,
    name,
    amount,
    category,
    repeat,
    due_day: dueDayFor(next_due_on, repeat, saved ?? undefined),
    next_due_on,
    notes: notes || null,
    updated_at: new Date().toISOString(),
  });
  return finish(error);
}

/** Stopped bills stay, so their history is kept. */
export async function setBillActive(
  id: string,
  active: boolean,
): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("bills")
    .update({ active, updated_at: new Date().toISOString() })
    .eq("id", id);
  return finish(error);
}

/** Its payments stay in Keuangan, without the link to the bill. */
export async function deleteBill(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("bills")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

/** Records the expense and moves the due date on by one period. */
export async function payBill(form: FormData): Promise<SaveResult> {
  const id = text(form, "id");
  const amount = parseAmount(text(form, "amount"));
  const paid_on = text(form, "paid_on");
  if (amount === null) return AMOUNT_HINT;
  if (!isDate(paid_on)) return "Isi tanggal bayar dengan tanggal yang ada.";
  if (paid_on > toDateString(new Date()))
    return "Tanggal bayar tidak boleh setelah hari ini.";

  const supabase = await createClient();
  // A page left open after paying still shows the old due date.
  const { data: bill } = await supabase
    .from("bills")
    .select("next_due_on")
    .eq("id", id)
    .maybeSingle();
  if (bill && bill.next_due_on !== text(form, "due"))
    return "Tagihan ini sudah ditandai lunas. Muat ulang halaman untuk melihat tanggal barunya.";

  const { error } = await supabase.rpc("pay_bill", {
    target: id,
    paid_amount: amount,
    paid_on,
  });
  if (error?.code === "P0001") return "Tagihan ini sudah dihentikan.";
  if (error?.code === "P0002") return "Tagihan tidak ditemukan.";
  return finish(error);
}

/** The debt triggers already explain their refusals in Indonesian. */
const finishDebt = (error: { code: string; message: string } | null) =>
  error?.code === "P0001" ? error.message : finish(error);

export async function saveDebt(form: FormData): Promise<SaveResult> {
  const kind = text(form, "kind");
  const person = text(form, "person");
  const amount = parseAmount(text(form, "amount"));
  const started_on = text(form, "started_on");
  const due_on = text(form, "due_on");
  const notes = text(form, "notes");
  if (!Object.hasOwn(DEBT_KIND, kind)) return "Pilih jenis dari daftar.";
  if (!person) return "Nama orang wajib diisi.";
  if (person.length > 80) return "Nama paling panjang 80 karakter.";
  if (amount === null) return AMOUNT_HINT;
  if (!isDate(started_on)) return "Isi tanggal pinjam dengan tanggal yang ada.";
  if (started_on > toDateString(new Date()))
    return "Tanggal pinjam tidak boleh setelah hari ini.";
  if (due_on && !isDate(due_on))
    return "Isi jatuh tempo dengan tanggal yang ada, atau kosongkan.";
  if (due_on && due_on < started_on)
    return "Jatuh tempo tidak boleh sebelum tanggal pinjam.";
  if (notes.length > 500) return "Catatan paling panjang 500 karakter.";

  const supabase = await createClient();
  const { error } = await supabase.from("debts").upsert({
    id: rowId(form),
    kind,
    person,
    amount,
    started_on,
    due_on: due_on || null,
    notes: notes || null,
    updated_at: new Date().toISOString(),
  });
  return finishDebt(error);
}

/** Its payments go with it. */
export async function deleteDebt(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("debts")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

/** Never recorded in Keuangan: lending or paying back is not income or spending. */
export async function addDebtPayment(form: FormData): Promise<SaveResult> {
  const debt_id = text(form, "debt_id");
  const amount = parseAmount(text(form, "amount"));
  const paid_on = text(form, "paid_on");
  const note = text(form, "note");
  if (amount === null) return AMOUNT_HINT;
  if (!isDate(paid_on)) return "Isi tanggal bayar dengan tanggal yang ada.";
  if (paid_on > toDateString(new Date()))
    return "Tanggal bayar tidak boleh setelah hari ini.";
  if (note.length > 200) return "Catatan paling panjang 200 karakter.";

  const supabase = await createClient();
  // The database compares the left amount under a lock, so another tab or a
  // second click cannot record the same payment twice.
  const { error } = await supabase.rpc("add_debt_payment", {
    target: debt_id,
    paid_amount: amount,
    paid_on,
    note,
    expected_left: Number(text(form, "left")),
  });
  return finishDebt(error);
}

/** A wrong payment is deleted and entered again, never edited. */
export async function deleteDebtPayment(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("debt_payments")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

export async function saveClient(form: FormData): Promise<SaveResult> {
  const name = text(form, "name");
  const company = text(form, "company");
  const email = text(form, "email");
  const phone = text(form, "phone");
  const notes = text(form, "notes");
  if (!name) return "Nama wajib diisi.";
  if (name.length > 80) return "Nama paling panjang 80 karakter.";
  if (company.length > 80) return "Perusahaan paling panjang 80 karakter.";
  if (email && !isEmail(email)) return "Email tidak valid.";
  if (phone && !isPhone(phone))
    return "Nomor telepon hanya berisi 6 sampai 15 angka, boleh dengan +, spasi, tanda hubung, dan kurung.";
  if (notes.length > 500) return "Catatan paling panjang 500 karakter.";

  const supabase = await createClient();
  const { error } = await supabase.from("clients").upsert({
    id: rowId(form),
    name,
    company: company || null,
    email: email || null,
    phone: phone || null,
    notes: notes || null,
    updated_at: new Date().toISOString(),
  });
  return finish(error);
}

/** Its projects stay, without a client. Its invoices keep it from going. */
export async function deleteClient(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("clients")
    .delete()
    .eq("id", text(form, "id"));
  if (error?.code === "23503")
    return "Klien ini masih punya faktur. Hapus fakturnya dulu.";
  return finish(error);
}

/**
 * The invoice functions and the lock on paid invoices explain themselves. The
 * page offers only what they allow, so a refusal means it shows an old state.
 */
function finishInvoice(error: { code: string; message: string } | null) {
  if (error?.code === "P0001") return `${error.message} Muat ulang halaman.`;
  if (error?.code === "P0002")
    return "Faktur tidak ditemukan. Muat ulang halaman.";
  return finish(error);
}

export async function saveInvoice(form: FormData): Promise<SaveResult> {
  const client_id = text(form, "client_id");
  const project_id = text(form, "project_id");
  const number = text(form, "number");
  const issued_on = text(form, "issued_on");
  const due_on = text(form, "due_on");
  const discount = text(form, "discount") || "0";
  const tax_rate = text(form, "tax_rate") || "0";
  const notes = text(form, "notes");
  if (!UUID.test(client_id)) return "Pilih klien dari daftar.";
  if (project_id && !UUID.test(project_id)) return "Pilih proyek dari daftar.";
  if (!number) return "Nomor faktur wajib diisi.";
  if (number.length > 30) return "Nomor faktur paling panjang 30 karakter.";
  if (!isDate(issued_on)) return "Isi tanggal faktur dengan tanggal yang ada.";
  if (!isDate(due_on)) return "Isi jatuh tempo dengan tanggal yang ada.";
  if (due_on < issued_on)
    return "Jatuh tempo tidak boleh sebelum tanggal faktur.";
  const items = parseItems(form);
  if (typeof items === "string") return items;
  if (!/^\d{1,12}$/.test(discount))
    return "Diskon diisi angka biasa tanpa titik, misalnya 250000.";
  if (!/^\d{1,3}$/.test(tax_rate) || Number(tax_rate) > 100)
    return "Pajak diisi persen bulat 0 sampai 100.";
  if (notes.length > 1000) return "Catatan paling panjang 1000 karakter.";
  const { subtotal, total } = invoiceTotals(
    items,
    Number(discount),
    Number(tax_rate),
  );
  if (Number(discount) > subtotal)
    return "Diskon tidak boleh lebih dari subtotal.";
  if (total <= 0) return "Total faktur harus lebih dari 0.";
  if (total > MAX_TOTAL) return "Total faktur paling besar Rp 999.999.999.999.";

  const supabase = await createClient();
  if (project_id) {
    // A deleted project is left to the foreign key below.
    const { data: project } = await supabase
      .from("projects")
      .select("client_id")
      .eq("id", project_id)
      .maybeSingle();
    if (project && project.client_id !== client_id)
      return "Proyek itu bukan milik klien ini.";
  }
  const { error } = await supabase.from("invoices").upsert({
    id: rowId(form),
    client_id,
    project_id: project_id || null,
    number,
    issued_on,
    due_on,
    items,
    discount: Number(discount),
    tax_rate: Number(tax_rate),
    notes: notes || null,
    updated_at: new Date().toISOString(),
  });
  if (error?.code === "23505") return "Nomor faktur itu sudah dipakai.";
  if (error?.code === "23503")
    return "Klien atau proyek itu sudah dihapus. Muat ulang halaman.";
  return finishInvoice(error);
}

/** Moves a draft to sent or back. Paid invoices stay as they are. */
export async function setInvoiceSent(
  id: string,
  sent: boolean,
): Promise<SaveResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invoices")
    .update({
      status: sent ? "sent" : "draft",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .neq("status", "paid")
    .select("id");
  if (!error && !data.length)
    return "Faktur ini sudah lunas atau sudah dihapus. Muat ulang halaman.";
  return finish(error);
}

/** Its income, if it was paid, stays in Keuangan. */
export async function deleteInvoice(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("invoices")
    .delete()
    .eq("id", text(form, "id"));
  return finish(error);
}

/** Records the total as income and marks the invoice paid, in one go. */
export async function payInvoice(form: FormData): Promise<SaveResult> {
  const paid_on = text(form, "paid_on");
  if (!isDate(paid_on)) return "Isi tanggal bayar dengan tanggal yang ada.";
  if (paid_on > toDateString(new Date()))
    return "Tanggal bayar tidak boleh setelah hari ini.";

  const id = text(form, "id");
  const supabase = await createClient();
  // A page left open while the invoice was changed elsewhere shows the old total.
  const { data: invoice } = await supabase
    .from("invoices")
    .select("total")
    .eq("id", id)
    .maybeSingle();
  if (invoice?.total != null && invoice.total !== Number(text(form, "total"))) {
    // The invoice stays unpaid, so the open dialog survives and shows the new total.
    revalidatePath("/", "layout");
    return `Total faktur ini sudah berubah menjadi ${formatRupiah(invoice.total)}. Periksa lagi, lalu simpan.`;
  }

  const { error } = await supabase.rpc("pay_invoice", {
    target: id,
    paid_date: paid_on,
  });
  return finishInvoice(error);
}

/** Deletes the income and sends the invoice back to sent. */
export async function unpayInvoice(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("unpay_invoice", {
    target: text(form, "id"),
  });
  return finishInvoice(error);
}

export async function saveAi(form: FormData): Promise<SaveResult> {
  const address = text(form, "base_url");
  const base_url = parseBaseUrl(address, allowHttp);
  if (!base_url)
    return parseBaseUrl(address, true)
      ? HTTPS_ONLY
      : `Alamat API tidak valid. Contoh: ${EXAMPLE_URL}.`;
  const model = text(form, "model");
  if (!model) return "Model wajib diisi.";
  if (model.length > 200) return "Nama model paling panjang 200 karakter.";

  const key = text(form, "api_key");
  // Copied text can hide characters that a request header cannot carry.
  if (/[^\x21-\x7e]/.test(key))
    return "Kunci API berisi karakter yang tidak dikenal. Salin ulang kuncinya.";
  const secret = process.env.AI_KEY_SECRET;
  if (key && !secret)
    return "AI_KEY_SECRET belum diisi di server, jadi kunci tidak bisa disimpan dengan aman.";

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) return "Sesi Anda berakhir. Masuk lagi.";
  const { data: saved, error: loadError } = await supabase
    .from("ai_settings")
    .select("base_url")
    .maybeSingle();
  if (loadError) return finish(loadError);

  // A saved key stays with its server, so it is never sent to another one.
  const { origin } = new URL(base_url);
  const keptKey = saved?.base_url.startsWith(`${origin}/`) ? undefined : null;
  const { error } = await supabase.from("ai_settings").upsert(
    {
      base_url,
      model,
      api_key:
        key && secret
          ? encrypt(key, secret, keyContext(auth.claims.sub, base_url))
          : keptKey,
    },
    { onConflict: "user_id" },
  );
  return finish(error);
}

export async function deleteAi(): Promise<SaveResult> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const { error } = await supabase
    .from("ai_settings")
    .delete()
    .eq("user_id", data?.claims.sub ?? "");
  return finish(error);
}

/** Asks a real question, because 9router lists its models even for a wrong key. */
export async function testAi(): Promise<{ ok: boolean; text: string }> {
  const loaded = await loadAi();
  if ("problem" in loaded) return { ok: false, text: loaded.problem };

  try {
    const stop = new AbortController();
    const timeout = AbortSignal.timeout(30_000);
    const { stream } = await createAssistant(
      loaded.ai,
      await createClient(),
    ).stream({
      prompt: "Balas hanya dengan kata: siap",
      abortSignal: AbortSignal.any([timeout, stop.signal]),
    });
    let answer = "";
    for await (const part of stream) {
      if (part.type === "error") throw part.error;
      if (part.type === "abort") throw timeout.reason;
      if (part.type === "text-delta") answer += part.text;
      if (answer.length > 60) break;
    }
    stop.abort();
    if (!answer.trim()) throw new AiError("AI tidak memberi jawaban.");
    return {
      ok: true,
      text: `Terhubung. Jawaban: "${answer.trim().slice(0, 60)}"`,
    };
  } catch (error) {
    return { ok: false, text: explain(error) };
  }
}

/** The database itself refuses this for everyone but the super admin. */
export async function setUserBlocked(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_user_blocked", {
    target: text(form, "id"),
    blocked: text(form, "blocked") === "true",
  });
  return finish(error);
}

/** The database itself refuses this for everyone but the super admin. */
export async function deleteUser(form: FormData): Promise<SaveResult> {
  const [email, confirm] = ["email", "confirm"].map((name) =>
    text(form, name).toLowerCase(),
  );
  if (confirm !== email) return "Email tidak sama.";

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_user", {
    target: text(form, "id"),
  });
  return finish(error);
}

export async function saveProfile(form: FormData): Promise<SaveResult> {
  const display_name = text(form, "display_name");
  if (!display_name) return "Nama wajib diisi.";
  // The name is part of the session cookie, which has limited room.
  if (display_name.length > 80) return "Nama paling panjang 80 karakter.";

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ data: { display_name } });
  // The header reads the name from the token, so it needs a new one.
  if (!error) await supabase.auth.refreshSession();
  return finish(error);
}

export async function changePassword(form: FormData): Promise<SaveResult> {
  // Not trimmed, because the login page does not trim passwords either.
  const [current, next, repeat] = ["current", "next", "repeat"].map((name) =>
    String(form.get(name) ?? ""),
  );
  const problem = passwordProblem(current, next, repeat);
  if (problem) return problem;

  const supabase = await createClient();
  const { data, error: userError } = await supabase.auth.getUser();
  if (userError) return finish(userError);

  // Supabase only checks the current password itself when the project requires it.
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: data.user.email ?? "",
    password: current,
  });
  if (signInError?.code === "invalid_credentials")
    return "Password lama salah.";
  if (signInError) return finish(signInError);

  const { error } = await supabase.auth.updateUser({
    password: next,
    current_password: current,
  });
  if (error?.code === "weak_password") return "Password baru terlalu lemah.";
  return finish(error);
}
