import { isToolUIPart } from "ai";
import {
  CalendarDays,
  ChartPie,
  Contact,
  FileText,
  FolderKanban,
  Gem,
  HandCoins,
  NotebookPen,
  Receipt,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRef, type ReactNode } from "react";

import {
  deleteMeeting,
  deleteNote,
  deleteTransaction,
  saveMeeting,
  saveNote,
  saveTransaction,
  type SaveResult,
} from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { nameCard, type CardOutput, type PreparedCard } from "@/lib/ai";
import { ASSET_STATUS, worthOf } from "@/lib/assets";
import type { AiMessage } from "@/lib/ai-server";
import { dueLabel } from "@/lib/bills";
import { BUDGET_STATUS } from "@/lib/budgets";
import { debtDueLabel, debtTitle } from "@/lib/debts";
import { formatDay, formatRupiah, formatTimes } from "@/lib/format";
import { invoiceStateLabel } from "@/lib/invoices";
import { NO_BOX } from "@/lib/notes";
import { PROJECT_STATUS } from "@/lib/project-status";
import { cn } from "@/lib/utils";

type Part = AiMessage["parts"][number];

const TASKS: Record<string, string> = {
  "tool-readFinance": "Membaca keuangan",
  "tool-readMeetings": "Membaca jadwal",
  "tool-readProjects": "Membaca proyek",
  "tool-readAssets": "Membaca aset",
  "tool-readBudgets": "Membaca anggaran",
  "tool-readBills": "Membaca tagihan",
  "tool-readDebts": "Membaca utang piutang",
  "tool-readClients": "Membaca klien",
  "tool-readInvoices": "Membaca faktur",
  "tool-searchNotes": "Membaca catatan",
  "tool-addTransaction": "Menyiapkan transaksi",
  "tool-addMeeting": "Menyiapkan meeting",
  "tool-addNote": "Menyiapkan catatan",
};

/** What the AI is doing right now, besides writing. */
export const currentTask = (part?: Part) =>
  part && isToolUIPart(part) && part.state.startsWith("input") && !isCard(part)
    ? TASKS[part.type]
    : undefined;

/** Something the AI prepared. Its output is what the user did with it. */
export const isCard = (
  part: Part,
): part is Extract<
  Part,
  {
    type: PreparedCard["type"];
    state: "input-available" | "output-available";
  }
> =>
  part.type.startsWith("tool-add") &&
  "state" in part &&
  (part.state === "input-available" || part.state === "output-available");

export const hasResult = (part: Part) =>
  isToolUIPart(part) && (part.state.startsWith("output") || isCard(part));

/** The data the AI looked up or prepared, as a card. */
export function AiResult({
  part,
  disabled,
  onOutput,
}: {
  part: Part;
  disabled: boolean;
  onOutput?: (id: string, output: CardOutput) => void;
}) {
  if (!isToolUIPart(part)) return null;
  if (isCard(part))
    return (
      <PreparedResult
        card={part}
        disabled={disabled}
        onOutput={(output) => onOutput?.(part.input.id, output)}
      />
    );
  if (part.state === "output-error")
    return (
      <p className="text-xs text-muted-foreground">
        Gagal {(TASKS[part.type] ?? "Membaca data").toLowerCase()}.
      </p>
    );
  if (part.state !== "output-available") return null;

  switch (part.type) {
    case "tool-readFinance": {
      const { from, to, income, expense, categories } = part.output;
      return (
        <Result
          icon={Wallet}
          title={`Keuangan ${formatPeriod(from, to)}`}
          href={`/keuangan?bulan=${to.slice(0, 7)}`}
        >
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3">
            {[
              { label: "Pemasukan", value: income },
              { label: "Pengeluaran", value: expense },
              { label: "Selisih", value: income - expense },
            ].map(({ label, value }) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-base font-semibold">
                  {formatRupiah(value)}
                </dd>
              </div>
            ))}
          </dl>
          <Rows
            empty="Tidak ada pengeluaran."
            rows={categories.map(({ category, total }) => ({
              key: category,
              label: category,
              detail: formatRupiah(total),
            }))}
          />
        </Result>
      );
    }
    case "tool-readMeetings": {
      const { from, to, meetings } = part.output;
      return (
        <Result
          icon={CalendarDays}
          title={`Jadwal ${formatPeriod(from, to)}`}
          href={`/jadwal?tanggal=${from}`}
        >
          <Rows
            empty="Tidak ada meeting."
            rows={meetings.map(({ id, title, date, start, end }) => ({
              key: id,
              label: title,
              detail: `${formatDay(date, { weekday: "short", day: "numeric", month: "short" })}, ${formatTimes(start, end)}`,
            }))}
          />
        </Result>
      );
    }
    case "tool-readProjects":
      return (
        <Result icon={FolderKanban} title="Proyek" href="/proyek">
          <Rows
            empty="Belum ada proyek."
            rows={part.output.projects.map(
              ({ id, name, status, late, due_date }) => ({
                key: id,
                label: name,
                href: `/proyek/${id}`,
                detail: [
                  late ? "Terlambat" : PROJECT_STATUS[status]?.label,
                  due_date && `tenggat ${formatDay(due_date)}`,
                ]
                  .filter(Boolean)
                  .join(", "),
              }),
            )}
          />
        </Result>
      );
    case "tool-readAssets": {
      const { summary, assets } = part.output;
      return (
        <Result icon={Gem} title="Aset" href="/aset">
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3">
            {[
              { label: "Nilai sekarang", value: summary.value },
              { label: "Harga beli", value: summary.cost },
            ].map(({ label, value }) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-base font-semibold">
                  {formatRupiah(value)}
                </dd>
              </div>
            ))}
          </dl>
          <Rows
            empty="Belum ada aset."
            rows={assets.map((asset) => {
              const worth = worthOf(asset);
              return {
                key: asset.id,
                label: asset.name,
                detail:
                  asset.status !== "owned"
                    ? ASSET_STATUS[asset.status]?.label
                    : worth === null
                      ? "Belum ada nilai"
                      : formatRupiah(worth),
              };
            })}
          />
        </Result>
      );
    }
    case "tool-readBudgets": {
      const { month, summary, rows } = part.output;
      return (
        <Result
          icon={ChartPie}
          title={`Anggaran ${formatDay(`${month}-01`, { month: "long", year: "numeric" })}`}
          href={`/anggaran?bulan=${month}`}
        >
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3">
            {[
              { label: "Total anggaran", value: summary.amount },
              { label: "Terpakai", value: summary.spent },
              {
                label: summary.left < 0 ? "Lewat" : "Sisa",
                value: Math.abs(summary.left),
              },
            ].map(({ label, value }) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-base font-semibold">
                  {formatRupiah(value)}
                </dd>
              </div>
            ))}
          </dl>
          <Rows
            empty="Belum ada anggaran."
            rows={rows.map(({ id, category, status, left }) => ({
              key: id,
              label: category,
              detail: `${BUDGET_STATUS[status].label}, ${left < 0 ? `lewat ${formatRupiah(-left)}` : `sisa ${formatRupiah(left)}`}`,
            }))}
          />
        </Result>
      );
    }
    case "tool-readBills": {
      const { today, summary, bills } = part.output;
      return (
        <Result icon={Receipt} title="Tagihan" href="/tagihan">
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3">
            {[
              { label: "Belum dibayar bulan ini", value: summary.unpaid },
              { label: "Sudah dibayar bulan ini", value: summary.paid },
            ].map(({ label, value }) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-base font-semibold">
                  {formatRupiah(value)}
                </dd>
              </div>
            ))}
          </dl>
          <Rows
            empty="Belum ada tagihan."
            rows={bills.map((bill) => ({
              key: bill.id,
              label: bill.name,
              detail: `${formatRupiah(bill.amount)}, ${dueLabel(bill, today)}`,
            }))}
          />
        </Result>
      );
    }
    case "tool-readDebts": {
      const { today, summary, debts } = part.output;
      return (
        <Result icon={HandCoins} title="Utang piutang" href="/utang-piutang">
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3">
            {[
              { label: "Utang belum dibayar", value: summary.payable },
              { label: "Piutang belum diterima", value: summary.receivable },
            ].map(({ label, value }) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-base font-semibold">
                  {formatRupiah(value)}
                </dd>
              </div>
            ))}
          </dl>
          <Rows
            empty="Belum ada utang piutang."
            rows={debts.map((debt) => ({
              key: debt.id,
              label: debtTitle(debt),
              detail: `${debt.left > 0 ? `Sisa ${formatRupiah(debt.left)}, ` : ""}${debtDueLabel(debt, today)}`,
            }))}
          />
        </Result>
      );
    }
    case "tool-readClients": {
      const { summary, clients } = part.output;
      return (
        <Result icon={Contact} title="Klien" href="/klien">
          <dl>
            <dt className="text-xs text-muted-foreground">
              Pemasukan dari klien
            </dt>
            <dd className="text-base font-semibold">
              {formatRupiah(summary.income)}
            </dd>
          </dl>
          <Rows
            empty="Belum ada klien."
            rows={clients.map((client) => ({
              key: client.id,
              label: client.name,
              href: `/klien/${client.id}`,
              detail: [
                client.company,
                client.phone ?? client.email,
                client.projects.length
                  ? `${client.projects.length} proyek, ${formatRupiah(client.income)}`
                  : "Belum ada proyek",
              ]
                .filter(Boolean)
                .join(", "),
            }))}
          />
        </Result>
      );
    }
    case "tool-readInvoices": {
      const { today, summary, invoices } = part.output;
      return (
        <Result icon={FileText} title="Faktur" href="/faktur">
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3">
            {[
              { label: "Belum dibayar", value: summary.unpaid },
              { label: "Lunas bulan ini", value: summary.paidThisMonth },
            ].map(({ label, value }) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-base font-semibold">
                  {formatRupiah(value)}
                </dd>
              </div>
            ))}
          </dl>
          <Rows
            empty="Belum ada faktur."
            rows={invoices.map((invoice) => ({
              key: invoice.id,
              label: `${invoice.number} · ${invoice.client}`,
              href: `/faktur/${invoice.id}`,
              // The tool names overdue as its own status; the label works it out again from sent.
              detail: `${formatRupiah(invoice.total)}, ${invoiceStateLabel(
                {
                  ...invoice,
                  status:
                    invoice.status === "overdue" ? "sent" : invoice.status,
                },
                today,
              )}`,
            }))}
          />
        </Result>
      );
    }
    case "tool-searchNotes": {
      const { query, found, notes } = part.output;
      return (
        <Result
          icon={NotebookPen}
          title={query ? `Catatan "${query}"` : "Catatan terbaru"}
          href="/catatan"
        >
          <Rows
            empty="Tidak ada catatan yang cocok."
            total={found}
            rows={notes.map(({ id, box_id, title, content }) => ({
              key: id,
              label: title || content,
              href: `/catatan/${box_id ?? NO_BOX}`,
            }))}
          />
        </Result>
      );
    }
  }
}

const formatDate = (date: string) =>
  formatDay(date, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

type CardRow = { label: string; value: string; wide?: boolean };

/** How each kind of card looks, and the actions of its form. */
function cardParts({ type, input }: PreparedCard) {
  switch (type) {
    case "tool-addTransaction":
      return {
        icon: Wallet,
        title: input.type === "income" ? "Pemasukan baru" : "Pengeluaran baru",
        rows: [
          { label: "Jumlah", value: formatRupiah(input.amount) },
          { label: "Kategori", value: input.category || "Tanpa kategori" },
          { label: "Tanggal", value: formatDate(input.occurred_on) },
          { label: "Catatan", value: input.note },
        ],
        save: saveTransaction,
        remove: deleteTransaction,
        page: "Keuangan",
        href: `/keuangan?bulan=${input.occurred_on.slice(0, 7)}`,
      };
    case "tool-addMeeting":
      return {
        icon: CalendarDays,
        title: "Meeting baru",
        rows: [
          { label: "Judul", value: input.title, wide: true },
          { label: "Tanggal", value: formatDate(input.date) },
          { label: "Jam", value: formatTimes(input.start, input.end) },
          { label: "Lokasi", value: input.location },
          { label: "Catatan", value: input.notes, wide: true },
        ],
        save: saveMeeting,
        remove: deleteMeeting,
        page: "Jadwal",
        href: `/jadwal?tanggal=${input.date}`,
      };
    case "tool-addNote":
      return {
        icon: NotebookPen,
        title: "Catatan baru",
        rows: [
          { label: "Judul", value: input.title, wide: true },
          { label: "Isi", value: input.content, wide: true },
          { label: "Kotak", value: input.box || "Tanpa kotak" },
          { label: "Tag", value: input.tags },
        ],
        save: saveNote,
        remove: deleteNote,
        page: "Catatan",
        href: `/catatan/${input.box_id || NO_BOX}`,
      };
  }
}

function PreparedResult({
  card,
  disabled,
  onOutput,
}: {
  card: PreparedCard;
  disabled: boolean;
  onOutput: (output: CardOutput) => void;
}) {
  const { icon, title, rows, save, remove, page, href } = cardParts(card);
  const { status, error } = card.output ?? {};
  const busy = status === "busy";
  const statusLine = useRef<HTMLParagraphElement>(null);

  async function run(
    action: (form: FormData) => Promise<SaveResult>,
    done: "saved" | "cancelled",
  ) {
    const form = new FormData();
    for (const [name, value] of Object.entries(card.input))
      form.set(name, String(value));
    // The buttons go away, and keyboard users would lose their place with them.
    statusLine.current?.focus();
    onOutput({ status: "busy" });
    const error = await action(form).catch(
      () =>
        "Tidak ada jawaban dari server. Periksa koneksi Anda, atau masuk lagi kalau sesi berakhir.",
    );
    onOutput(error ? { status: "failed", error } : { status: done });
  }

  return (
    <Result icon={icon} title={title}>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3">
        {rows.map(
          ({ label, value, wide }: CardRow) =>
            value && (
              <div
                key={label}
                className={cn("min-w-0", wide && "col-span-full")}
              >
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-medium break-words whitespace-pre-wrap">
                  {value}
                </dd>
              </div>
            ),
        )}
      </dl>
      <div className="flex flex-wrap items-center gap-2">
        <p
          ref={statusLine}
          role="status"
          tabIndex={-1}
          className={cn(
            "min-w-0 rounded-sm break-words text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            status === "failed" && "text-destructive",
          )}
        >
          {status === "saved" ? (
            <>
              Tersimpan.{" "}
              <Link
                href={href}
                className="text-foreground underline underline-offset-4"
              >
                Lihat di {page}
              </Link>
            </>
          ) : status === "cancelled" ? (
            "Dibatalkan."
          ) : busy ? (
            "Memproses..."
          ) : (
            (error ?? "Belum disimpan.")
          )}
        </p>
        {status !== "saved" && status !== "cancelled" && (
          <div className="ml-auto flex gap-2">
            <Button
              variant="outline"
              aria-label={`Batal, ${nameCard(card)}`}
              disabled={disabled || busy}
              onClick={() => {
                // A failed try may still have reached the database.
                if (card.output) return run(remove, "cancelled");
                statusLine.current?.focus();
                onOutput({ status: "cancelled" });
              }}
            >
              Batal
            </Button>
            <Button
              aria-label={`Simpan ${nameCard(card)}`}
              disabled={disabled || busy}
              onClick={() => run(save, "saved")}
            >
              Simpan
            </Button>
          </div>
        )}
      </div>
    </Result>
  );
}

const formatPeriod = (from: string, to: string) => {
  const end = formatDay(to, { dateStyle: "medium" });
  return from === to ? end : `${formatDay(from)} sampai ${end}`;
};

function Result({
  icon: Icon,
  title,
  href,
  children,
}: {
  icon: LucideIcon;
  title: string;
  href?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="grid grid-cols-1 gap-3 rounded-md border p-3"
    >
      <div className="flex items-start gap-2">
        <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
        <p className="min-w-0 flex-1 font-medium break-words">{title}</p>
        {href && (
          <Link href={href} className="shrink-0 underline underline-offset-4">
            Buka
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

const SHOWN = 5;

function Rows({
  rows,
  total = rows.length,
  empty,
}: {
  rows: { key: string; label: string; detail?: string; href?: string }[];
  total?: number;
  empty: string;
}) {
  if (rows.length === 0)
    return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="grid grid-cols-1 gap-1.5">
      {rows.slice(0, SHOWN).map(({ key, label, detail, href }) => (
        <li
          key={key}
          className="flex flex-wrap items-baseline justify-between gap-x-4"
        >
          <span className="max-w-full truncate">
            {href ? (
              <Link href={href} className="hover:underline">
                {label}
              </Link>
            ) : (
              label
            )}
          </span>
          <span className="min-w-0 wrap-anywhere text-muted-foreground">
            {detail}
          </span>
        </li>
      ))}
      {total > SHOWN && (
        <li className="text-muted-foreground">dan {total - SHOWN} lainnya</li>
      )}
    </ul>
  );
}
