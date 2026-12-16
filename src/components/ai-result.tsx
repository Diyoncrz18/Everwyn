import { isToolUIPart } from "ai";
import {
  CalendarDays,
  FolderKanban,
  NotebookPen,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRef, type ReactNode } from "react";

import {
  deleteTransaction,
  saveTransaction,
  type SaveResult,
} from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import type { CardOutput, NewTransaction } from "@/lib/ai";
import type { AiMessage } from "@/lib/ai-server";
import { formatDay, formatRupiah, formatTimes } from "@/lib/format";
import { NO_BOX } from "@/lib/notes";
import { PROJECT_STATUS } from "@/lib/project-status";
import { cn } from "@/lib/utils";

type Part = AiMessage["parts"][number];

const SOURCES: Record<string, string> = {
  "tool-readFinance": "keuangan",
  "tool-readMeetings": "jadwal",
  "tool-readProjects": "proyek",
  "tool-searchNotes": "catatan",
};

/** What the AI is looking up right now, if anything. */
export const lookingUp = (part?: Part) =>
  part && isToolUIPart(part) && part.state.startsWith("input")
    ? SOURCES[part.type]
    : undefined;

/** A transaction the AI prepared. Its output is what the user did with it. */
export const isCard = (
  part: Part,
): part is Extract<
  Part,
  {
    type: "tool-addTransaction";
    state: "input-available" | "output-available";
  }
> =>
  part.type === "tool-addTransaction" &&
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
      <TransactionCard
        transaction={part.input}
        output={part.output}
        disabled={disabled}
        onOutput={(output) => onOutput?.(part.input.id, output)}
      />
    );
  if (part.state === "output-error")
    return (
      <p className="text-xs text-muted-foreground">
        {part.type === "tool-addTransaction"
          ? "Gagal menyiapkan transaksi."
          : `Gagal membaca ${SOURCES[part.type] ?? "data"}.`}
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

function TransactionCard({
  transaction,
  output,
  disabled,
  onOutput,
}: {
  transaction: NewTransaction;
  output?: CardOutput;
  disabled: boolean;
  onOutput: (output: CardOutput) => void;
}) {
  const { id, type, amount, category, note, occurredOn } = transaction;
  const { status, error } = output ?? {};
  const busy = status === "busy";
  const statusLine = useRef<HTMLParagraphElement>(null);
  const kind = type === "income" ? "Pemasukan" : "Pengeluaran";
  const what = `${kind.toLowerCase()} ${formatRupiah(amount)}`;

  async function run(
    action: (form: FormData) => Promise<SaveResult>,
    done: "saved" | "cancelled",
  ) {
    const form = new FormData();
    form.set("id", id);
    form.set("type", type);
    form.set("amount", String(amount));
    form.set("category", category);
    form.set("note", note);
    form.set("occurred_on", occurredOn);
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
    <Result icon={Wallet} title={`${kind} baru`}>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3">
        {[
          { label: "Jumlah", value: formatRupiah(amount) },
          { label: "Kategori", value: category || "Tanpa kategori" },
          {
            label: "Tanggal",
            value: formatDay(occurredOn, {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
            }),
          },
          { label: "Catatan", value: note },
        ].map(
          ({ label, value }) =>
            value && (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-medium break-words">{value}</dd>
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
                href={`/keuangan?bulan=${occurredOn.slice(0, 7)}`}
                className="text-foreground underline underline-offset-4"
              >
                Lihat di Keuangan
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
              aria-label={`Batal, ${what}`}
              disabled={disabled || busy}
              onClick={() => {
                // A failed try may still have reached the database.
                if (output) return run(deleteTransaction, "cancelled");
                statusLine.current?.focus();
                onOutput({ status: "cancelled" });
              }}
            >
              Batal
            </Button>
            <Button
              aria-label={`Simpan ${what}`}
              disabled={disabled || busy}
              onClick={() => run(saveTransaction, "saved")}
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
          <span className="text-muted-foreground">{detail}</span>
        </li>
      ))}
      {total > SHOWN && (
        <li className="text-muted-foreground">dan {total - SHOWN} lainnya</li>
      )}
    </ul>
  );
}
