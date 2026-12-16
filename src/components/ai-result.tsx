import { isToolUIPart } from "ai";
import {
  CalendarDays,
  FolderKanban,
  NotebookPen,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import type { AiMessage } from "@/lib/ai-server";
import { formatDay, formatRupiah, formatTimes } from "@/lib/format";
import { NO_BOX } from "@/lib/notes";
import { PROJECT_STATUS } from "@/lib/project-status";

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

export const hasResult = (part: Part) =>
  isToolUIPart(part) && part.state.startsWith("output");

/** The data the AI looked up, as a card. */
export function AiResult({ part }: { part: Part }) {
  if (!isToolUIPart(part)) return null;
  if (part.state === "output-error")
    return (
      <p className="text-xs text-muted-foreground">
        Gagal membaca {SOURCES[part.type] ?? "data"}.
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
  href: string;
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
        <Link href={href} className="shrink-0 underline underline-offset-4">
          Buka
        </Link>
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
