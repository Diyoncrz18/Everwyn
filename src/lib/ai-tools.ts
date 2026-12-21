import type { SupabaseClient } from "@supabase/supabase-js";
import { tool } from "ai";
import { z } from "zod";

import { ASSET_STATUS, summarize } from "./assets.ts";
import { billStatus, billSummary, repeatLabel } from "./bills.ts";
import { budgetUsage } from "./budgets.ts";
import { parseDate } from "./calendar.ts";
import { parseMonth } from "./cashflow.ts";
import { clientStats, clientSummary } from "./clients.ts";
import type { Database } from "./database.types.ts";
import { addDays, addMonths, daysIn } from "./dates.ts";
import {
  byDue,
  byLastPayment,
  debtStatus,
  debtSummary,
  withBalance,
} from "./debts.ts";
import { midnight, toDateString, toLocal } from "./format.ts";
import {
  INVOICE_COLUMNS,
  type Invoice,
  invoiceState,
  invoiceSummary,
} from "./invoices.ts";
import { matches, parseTags } from "./notes.ts";
import { isLate } from "./project-status.ts";

const day = z
  .string()
  .refine((value) => value && parseDate(value, "") === value, {
    message: "Pakai tanggal yang ada, dengan bentuk YYYY-MM-DD.",
    abort: true,
  })
  .describe("Tanggal, YYYY-MM-DD");

export const period = z
  .object({ from: day, to: day })
  .refine(({ from, to }) => from <= to && to <= addDays(from, 366), {
    message: "from tidak boleh setelah to, dan paling lama satu tahun.",
  });

// One row id for every card, so saving it twice cannot add a second row.
const withId = <T extends object>(input: T) => ({
  ...input,
  id: crypto.randomUUID(),
});

// What the AI fills in for a card has the names and limits of the form that
// adds the same thing by hand, because it is saved by the same action.
export const newTransaction = z
  .object({
    type: z.enum(["income", "expense"]),
    amount: z
      .int()
      .min(1)
      .max(999_999_999_999)
      .describe(
        "Rupiah, angka bulat: 50 ribu adalah 50000, 1,5 jt adalah 1500000",
      ),
    category: z
      .string()
      .max(60)
      .describe("Satu atau dua kata, boleh kosong kalau tidak jelas"),
    note: z.string().max(200).describe("Keterangan singkat, boleh kosong"),
    occurred_on: day.refine((value) => value <= toDateString(new Date()), {
      message: "Transaksi tidak bisa dicatat untuk tanggal setelah hari ini.",
    }),
  })
  .transform(withId);

const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

/** HH:MM, or a time that does not exist when that is the next day. */
const hourAfter = (time: string) =>
  `${String(Number(time.slice(0, 2)) + 1).padStart(2, "0")}${time.slice(2)}`;

export const newMeeting = z
  .object({
    title: z.string().trim().min(1).max(120),
    date: day.refine((value) => value >= toDateString(new Date()), {
      message: "Meeting baru tidak bisa dibuat untuk tanggal yang sudah lewat.",
    }),
    start: z
      .string()
      .refine(isTime, { message: "Pakai jam 24 jam dengan bentuk HH:MM." })
      .describe("Jam mulai, HH:MM"),
    end: z
      .string()
      .describe("Jam selesai, HH:MM, kosong kalau tidak disebut pengguna"),
    location: z.string().max(200).describe("Tempat atau tautan, boleh kosong"),
    notes: z.string().max(500).describe("Keterangan, boleh kosong"),
  })
  .transform((input) => ({
    ...input,
    end: input.end || hourAfter(input.start),
  }))
  .refine(({ start, end }) => isTime(end) && end > start, {
    message:
      "Jam selesai harus setelah jam mulai di hari yang sama, dengan bentuk HH:MM.",
  })
  .transform(withId);

const newNote = z.object({
  content: z
    .string()
    .trim()
    .min(1)
    .describe("Isi catatan, sesuai kata pengguna tanpa tambahan"),
  title: z.string().max(120).describe("Kosong kalau tidak disebut pengguna"),
  tags: z
    .string()
    .max(200)
    .transform((value) => parseTags(value).join(", "))
    .describe("Dipisah koma, kosong kalau tidak disebut pengguna"),
  box: z
    .string()
    .describe("Nama kotak yang disebut pengguna, kosong kalau tidak disebut"),
});

/** What the user did with a card. */
const cardOutput = z.object({
  status: z.enum(["busy", "failed", "saved", "cancelled"]),
  error: z.string().optional(),
});

/**
 * What the AI can do by itself: look things up, and prepare new things that
 * only the user can save. The database shows it nothing but the rows of the
 * signed-in user.
 */
export const createTools = (supabase: SupabaseClient<Database>) => ({
  // Every "add" tool is a card: without execute the AI stops and waits for the user.
  addTransaction: tool({
    description:
      "Menyiapkan satu pemasukan atau pengeluaran baru sebagai kartu. Baru tersimpan setelah pengguna menekan Simpan di kartu itu.",
    inputSchema: newTransaction,
    outputSchema: cardOutput,
  }),

  addMeeting: tool({
    description:
      "Menyiapkan satu meeting baru sebagai kartu. Baru tersimpan setelah pengguna menekan Simpan di kartu itu.",
    inputSchema: newMeeting,
    outputSchema: cardOutput,
  }),

  addNote: tool({
    description:
      "Menyiapkan satu catatan baru sebagai kartu. Baru tersimpan setelah pengguna menekan Simpan di kartu itu.",
    inputSchema: newNote.transform(async ({ box, ...note }, context) => {
      const card = withId({ ...note, color: "gray", box: "", box_id: "" });
      const wanted = box.trim().toLowerCase();
      if (!wanted) return card;

      const { data, error } = await supabase
        .from("note_boxes")
        .select("id, name");
      const found = (data ?? []).filter(
        ({ name }) => name.trim().toLowerCase() === wanted,
      );
      if (found.length === 1)
        return { ...card, box: found[0].name, box_id: found[0].id };

      // Never another place by itself: the AI has to ask the user.
      context.addIssue({
        code: "custom",
        message: error
          ? "Daftar kotak tidak bisa dibaca."
          : found.length > 1
            ? `Ada ${found.length} kotak bernama "${box}", jadi pengguna perlu menyimpannya sendiri di halaman Catatan.`
            : `Tidak ada kotak bernama "${box}". Kotak yang ada: ${JSON.stringify(data.map(({ name }) => name))}.`,
      });
      return z.NEVER;
    }),
    outputSchema: cardOutput,
  }),

  readFinance: tool({
    description:
      "Membaca keuangan pengguna dalam rentang tanggal: total pemasukan dan pengeluaran, pengeluaran per kategori, dan paling banyak 100 transaksi terbaru. Nilainya rupiah.",
    inputSchema: period,
    async execute({ from, to }) {
      const [days, categories, transactions] = await Promise.all([
        supabase
          .from("daily_cashflow")
          .select("income, expense, transaction_count")
          .gte("occurred_on", from)
          .lte("occurred_on", to),
        supabase.rpc("expense_by_category", { from_date: from, to_date: to }),
        supabase
          .from("transactions")
          .select("occurred_on, type, amount, category, note")
          .gte("occurred_on", from)
          .lte("occurred_on", to)
          .order("occurred_on", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(100),
      ]);
      const error = days.error ?? categories.error ?? transactions.error;
      if (error) throw new Error(error.message);

      const sum = (key: "income" | "expense" | "transaction_count") =>
        (days.data ?? []).reduce((total, row) => total + (row[key] ?? 0), 0);
      return {
        from,
        to,
        income: sum("income"),
        expense: sum("expense"),
        transactionCount: sum("transaction_count"),
        categories: categories.data ?? [],
        transactions: transactions.data ?? [],
      };
    },
  }),

  readMeetings: tool({
    description:
      "Membaca jadwal meeting pengguna dalam rentang tanggal, paling banyak 100, urut dari yang paling awal.",
    inputSchema: period,
    async execute({ from, to }) {
      const { data, error } = await supabase
        .from("meetings")
        .select("id, title, location, notes, starts_at, ends_at")
        .gte("starts_at", midnight(from))
        .lt("starts_at", midnight(addDays(to, 1)))
        .order("starts_at")
        .limit(100);
      if (error) throw new Error(error.message);

      return {
        from,
        to,
        meetings: data.map(({ starts_at, ends_at, ...meeting }) => {
          const { date, time } = toLocal(starts_at);
          return { ...meeting, date, start: time, end: toLocal(ends_at).time };
        }),
      };
    },
  }),

  readProjects: tool({
    description:
      "Membaca semua proyek pengguna: status, tenggat, apakah terlambat, nama kliennya (client, kosong kalau tanpa klien), serta pemasukan dan pengeluarannya dalam rupiah.",
    inputSchema: z.object({}),
    async execute() {
      const [projects, totals] = await Promise.all([
        supabase
          .from("projects")
          .select("id, name, status, start_date, due_date, clients(name)")
          .order("due_date", { nullsFirst: false }),
        supabase.from("project_totals").select("project_id, income, expense"),
      ]);
      const error = projects.error ?? totals.error;
      if (error) throw new Error(error.message);

      const today = toDateString(new Date());
      const ofStatus = (done: boolean) =>
        (projects.data ?? []).filter(
          ({ status }) => (status === "done") === done,
        );
      return {
        // The card only shows the first few, so finished projects go last.
        projects: [...ofStatus(false), ...ofStatus(true)].map(
          ({ clients, ...project }) => {
            const total = totals.data?.find(
              (row) => row.project_id === project.id,
            );
            return {
              ...project,
              client: clients?.name ?? null,
              late: isLate(project, today),
              income: total?.income ?? 0,
              expense: total?.expense ?? 0,
            };
          },
        ),
      };
    },
  }),

  readAssets: tool({
    description:
      "Membaca semua aset pengguna (barang dan investasi): kategori, status (owned dimiliki, sold dijual, gone hilang atau rusak), harga beli, nilai sekarang, dan garansi, serta ringkasan aset yang masih dimiliki. Nilainya rupiah; nilai aset tanpa nilai sekarang adalah harga belinya, dan gain adalah selisih nilai dengan harga beli, hanya untuk aset yang punya harga beli.",
    inputSchema: z.object({}),
    async execute() {
      const { data, error } = await supabase
        .from("assets")
        .select(
          "id, name, category, status, purchased_on, purchase_price, current_value, warranty_until, location, notes",
        )
        .order("name");
      if (error) throw new Error(error.message);

      return {
        summary: summarize(data),
        // The card only shows the first few, so owned assets go first.
        assets: Object.keys(ASSET_STATUS).flatMap((status) =>
          data.filter((asset) => asset.status === status),
        ),
      };
    },
  }),

  readBudgets: tool({
    description:
      "Membaca anggaran belanja pengguna untuk satu bulan. Tiap anggaran adalah batas pengeluaran satu kategori yang sama setiap bulan. Hasilnya per kategori: amount (batas), spent (terpakai bulan itu), left (sisa, minus kalau lewat), share (1 berarti 100%), dan status (safe aman, warning hampir habis mulai 80%, over lewat). Kategori pengeluaran dicocokkan tanpa memedulikan huruf besar kecil. unbudgeted adalah pengeluaran bulan itu yang kategorinya belum punya anggaran. Nilainya rupiah.",
    inputSchema: z.object({
      month: z
        .string()
        .nullish()
        .describe("Bulan YYYY-MM, kosongkan untuk bulan ini"),
    }),
    async execute(input) {
      // Months still to come show this month, like the Anggaran page.
      const month = parseMonth(input.month, toDateString(new Date()));
      const [budgets, spending] = await Promise.all([
        supabase
          .from("budgets")
          .select("id, category, amount")
          .order("category"),
        supabase.rpc("expense_by_category", {
          from_date: `${month}-01`,
          to_date: `${month}-${daysIn(month)}`,
        }),
      ]);
      const error = budgets.error ?? spending.error;
      if (error) throw new Error(error.message);

      return {
        month,
        ...budgetUsage(budgets.data ?? [], spending.data ?? []),
      };
    },
  }),

  readBills: tool({
    description:
      "Membaca semua tagihan rutin dan langganan pengguna. Tiap tagihan berulang bulanan (monthly) atau tahunan (yearly); next_due_on adalah jatuh tempo berikutnya dan due_day tanggalnya. status: late terlambat (jatuh tempo sebelum today), soon dalam 7 hari, later lebih dari 7 hari lagi, stopped dihentikan. Tagihan aktif didahulukan, urut jatuh tempo. summary untuk bulan ini: unpaid dan unpaidCount (tagihan aktif yang jatuh tempo sampai akhir bulan, termasuk yang terlambat), lateCount, paid dan paidCount (pembayaran tagihan bulan ini), perMonth (biaya rutin per bulan, tagihan tahunan dibagi 12), activeCount. Nilainya rupiah.",
    inputSchema: z.object({}),
    async execute() {
      const today = toDateString(new Date());
      const month = today.slice(0, 7);
      const [bills, payments] = await Promise.all([
        supabase
          .from("bills")
          .select(
            "id, name, amount, category, repeat, due_day, next_due_on, active, notes",
          )
          .order("next_due_on"),
        supabase
          .from("transactions")
          .select("amount")
          .not("bill_id", "is", null)
          .gte("occurred_on", `${month}-01`)
          .lt("occurred_on", `${addMonths(month, 1)}-01`),
      ]);
      const error = bills.error ?? payments.error;
      if (error) throw new Error(error.message);

      const rows = bills.data ?? [];
      return {
        today,
        summary: billSummary(rows, payments.data ?? [], today),
        // The card only shows the first few, so active bills go first.
        bills: [true, false].flatMap((active) =>
          rows
            .filter((bill) => bill.active === active)
            .map((bill) => ({
              ...bill,
              status: billStatus(bill, today),
              repeat_label: repeatLabel(bill),
            })),
        ),
      };
    },
  }),

  readDebts: tool({
    description:
      "Membaca semua utang dan piutang pengguna. kind payable adalah utang (uang yang pengguna pinjam dari person), receivable adalah piutang (uang yang pengguna pinjamkan kepada person). amount jumlah pinjaman, started_on tanggal pinjam, due_on jatuh tempo (boleh kosong), paid yang sudah dibayar lewat cicilan (payments, terbaru dulu), left sisanya. status: paid lunas, late terlambat (jatuh tempo sebelum today), soon dalam 7 hari, later lebih dari 7 hari lagi, open tanpa jatuh tempo. Yang belum lunas didahulukan, urut jatuh tempo. summary dari yang belum lunas: payable dan payableCount (utang belum dibayar), payableLate, receivable dan receivableCount (piutang belum diterima), receivableLate, net (piutang dikurangi utang). Utang piutang tidak dicatat di Keuangan. Nilainya rupiah.",
    inputSchema: z.object({}),
    async execute() {
      const today = toDateString(new Date());
      const { data, error } = await supabase
        .from("debts")
        .select(
          "id, kind, person, amount, started_on, due_on, notes, debt_payments(id, debt_id, amount, paid_on, note)",
        )
        .order("person")
        .order("created_at", {
          referencedTable: "debt_payments",
          ascending: false,
        });
      if (error) throw new Error(error.message);

      const rows = withBalance(data ?? []);
      return {
        today,
        summary: debtSummary(rows, today),
        // The card only shows the first few, so unpaid debts go first.
        debts: [
          ...rows.filter((debt) => debt.left > 0).sort(byDue),
          ...rows.filter((debt) => debt.left <= 0).sort(byLastPayment),
        ].map((debt) => ({ ...debt, status: debtStatus(debt, today) })),
      };
    },
  }),

  readClients: tool({
    description:
      "Membaca semua klien pengguna, urut nama: perusahaan, email, nomor telepon (phone), catatan, proyeknya (nama dan status: planned direncanakan, active berjalan, on_hold ditunda, done selesai), dan income, yaitu jumlah pemasukan semua proyek klien itu. Pengeluaran proyek tidak dihitung. summary: clients jumlah klien, withProjects klien yang punya proyek, active proyek berjalan, projects jumlah proyek klien, income pemasukan dari semua klien. Nilainya rupiah.",
    inputSchema: z.object({}),
    async execute() {
      const [clients, projects, totals] = await Promise.all([
        supabase
          .from("clients")
          .select("id, name, company, email, phone, notes")
          .order("name"),
        supabase
          .from("projects")
          .select("id, name, status, client_id")
          .order("name"),
        supabase.from("project_totals").select("project_id, income"),
      ]);
      const error = clients.error ?? projects.error ?? totals.error;
      if (error) throw new Error(error.message);

      const rows = clients.data ?? [];
      const stats = clientStats(projects.data ?? [], totals.data ?? []);
      return {
        summary: clientSummary(rows, stats),
        clients: rows.map((client) => ({
          ...client,
          projects: (projects.data ?? [])
            .filter((project) => project.client_id === client.id)
            .map(({ name, status }) => ({ name, status })),
          income: stats.get(client.id)?.income ?? 0,
        })),
      };
    },
  }),

  readInvoices: tool({
    description:
      "Membaca semua faktur yang pengguna buat untuk kliennya: nomor (number), klien (client), proyek (project, kosong kalau tanpa proyek), tanggal faktur (issued_on), jatuh tempo (due_on), tanggal bayar (paid_on), item (description, quantity, unit_price), subtotal, diskon (discount), pajak (tax_rate, persen dari subtotal setelah diskon), dan total. status: draft draf belum dikirim, sent terkirim, overdue lewat jatuh tempo (terkirim dan due_on sebelum today), paid lunas. Yang belum lunas didahulukan, urut jatuh tempo, lalu yang lunas, terbaru dulu. summary: unpaid dan unpaidCount (faktur terkirim yang belum dibayar, termasuk yang lewat jatuh tempo), overdueCount, paidThisMonth dan paidThisMonthCount (lunas bulan ini), drafts (jumlah draf). Faktur lunas tercatat sebagai pemasukan kategori Faktur di Keuangan. Nilainya rupiah.",
    inputSchema: z.object({}),
    async execute() {
      const today = toDateString(new Date());
      const { data, error } = await supabase
        .from("invoices")
        .select(`${INVOICE_COLUMNS}, clients(name), projects(name)`)
        .order("due_on");
      if (error) throw new Error(error.message);

      // The database checks items and computes the totals, so they are never null.
      const rows = (data ?? []) as (Invoice & {
        clients: { name: string };
        projects: { name: string } | null;
      })[];
      return {
        today,
        summary: invoiceSummary(rows, today),
        // The card only shows the first few, so unpaid invoices go first.
        invoices: [
          ...rows.filter((row) => row.status !== "paid"),
          ...rows
            .filter((row) => row.status === "paid")
            .sort((a, b) => (b.paid_on ?? "").localeCompare(a.paid_on ?? "")),
        ].map((row) => ({
          id: row.id,
          number: row.number,
          client: row.clients.name,
          project: row.projects?.name ?? null,
          issued_on: row.issued_on,
          due_on: row.due_on,
          status: invoiceState(row, today),
          paid_on: row.paid_on,
          items: row.items,
          subtotal: row.subtotal,
          discount: row.discount,
          tax_rate: row.tax_rate,
          total: row.total,
        })),
      };
    },
  }),

  searchNotes: tool({
    description:
      "Mencari catatan pengguna yang memuat semua kata yang dicari di judul, isi, atau tag. Tanpa kata, hasilnya catatan yang terakhir diubah. Paling banyak 20 catatan, dan isi yang panjang dipotong.",
    inputSchema: z.object({
      query: z.string().describe("Kata yang dicari, boleh kosong"),
    }),
    async execute({ query }) {
      // shortcut: searches the 1000 newest notes, use full-text search when people have more.
      const { data, error } = await supabase
        .from("notes")
        .select("id, box_id, title, content, tags, updated_at")
        .eq("archived", false)
        .order("updated_at", { ascending: false })
        .limit(1000);
      if (error) throw new Error(error.message);

      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      const found = data.filter((note) =>
        words.every((word) => matches(note, word)),
      );
      return {
        query,
        found: found.length,
        notes: found.slice(0, 20).map(({ content, ...note }) => ({
          ...note,
          content: content.slice(0, 1500),
        })),
      };
    },
  }),
});
