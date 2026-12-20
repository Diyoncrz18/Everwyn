import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import {
  AgendaView,
  MonthView,
  TimeView,
  type DueItem,
} from "@/components/calendar-views";
import { CARD } from "@/components/dashboard-card";
import {
  AddCategory,
  AddMeeting,
  DeleteCategory,
  EditCategory,
} from "@/components/forms";
import { MeetingList } from "@/components/meeting-list";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  VIEWS,
  monthGrid,
  moveDate,
  parseDate,
  parseView,
  weekOf,
  type View,
} from "@/lib/calendar";
import { addDays } from "@/lib/dates";
import { formatDay, midnight, toDateString } from "@/lib/format";
import { MEETING_COLUMNS, toMeeting } from "@/lib/meetings";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Jadwal | Everwyn" };

// Default color of each new category in turn, so that they differ.
const COLORS = ["#0d9488", "#2563eb", "#f97316", "#e11d48", "#9333ea"];

type UrlFor = (view: View, date: string) => string;

export default function SchedulePage({ searchParams }: PageProps<"/jadwal">) {
  return (
    <Suspense fallback={<Skeleton className="h-[50rem] w-full" />}>
      {searchParams.then(({ tampilan, tanggal, kategori }) => (
        <Schedule tampilan={tampilan} tanggal={tanggal} kategori={kategori} />
      ))}
    </Suspense>
  );
}

async function Schedule({
  tampilan,
  tanggal,
  kategori,
}: Awaited<PageProps<"/jadwal">["searchParams"]>) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const now = new Date();
  const today = toDateString(now);
  const view = parseView(tampilan);
  const date = parseDate(tanggal, today);
  // Every view shows part of this month's whole weeks, as does the mini calendar.
  const grid = monthGrid(date);
  const [visible, next, saved, projectRows, billRows, debtRows] =
    await Promise.all([
      supabase
        .from("meetings")
        .select(MEETING_COLUMNS)
        .gte("starts_at", midnight(grid[0]))
        .lt("starts_at", midnight(addDays(grid[grid.length - 1], 1)))
        .order("starts_at"),
      supabase
        .from("meetings")
        .select(MEETING_COLUMNS)
        .gte("ends_at", now.toISOString())
        .order("starts_at")
        .limit(5),
      supabase
        .from("meeting_categories")
        .select("id, name, color")
        .order("name"),
      supabase.from("projects").select("id, name").order("name"),
      supabase
        .from("bills")
        .select("id, name, amount, next_due_on")
        .eq("active", true)
        .gte("next_due_on", grid[0])
        .lte("next_due_on", grid[grid.length - 1])
        .order("next_due_on")
        .order("name"),
      supabase
        .from("debts")
        .select("id, kind, person, amount, due_on, debt_payments(amount)")
        .gte("due_on", grid[0])
        .lte("due_on", grid[grid.length - 1])
        .order("due_on")
        .order("person"),
    ]);
  const error =
    visible.error ??
    next.error ??
    saved.error ??
    projectRows.error ??
    billRows.error ??
    debtRows.error;
  if (error) throw new Error(`Gagal memuat jadwal: ${error.message}`);

  const categories = saved.data ?? [];
  const projects = projectRows.data ?? [];
  const selected = categories.find(({ id }) => id === kategori)?.id;
  const meetings = (visible.data ?? [])
    .filter((row) => !selected || row.category_id === selected)
    .map((row) => toMeeting(row, categories));
  // Bills and debts have no meeting category, so a category filter hides them.
  const due: DueItem[] = selected
    ? []
    : [
        ...(billRows.data ?? []).map((bill) => ({
          id: bill.id,
          kind: "bill" as const,
          name: bill.name,
          amount: bill.amount,
          date: bill.next_due_on,
        })),
        ...(debtRows.data ?? [])
          .map(({ debt_payments, ...debt }) => ({
            id: debt.id,
            // The database allows only these two.
            kind: debt.kind as "payable" | "receivable",
            name: debt.person,
            amount: debt_payments.reduce(
              (left, payment) => left - payment.amount,
              debt.amount,
            ),
            date: debt.due_on!,
          }))
          .filter((debt) => debt.amount > 0),
      ];
  const upcoming = (next.data ?? []).map((row) => toMeeting(row, categories));
  const urlWith =
    (category?: string): UrlFor =>
    (nextView, nextDate) =>
      `/jadwal?tampilan=${nextView}&tanggal=${nextDate}${category ? `&kategori=${category}` : ""}`;
  const url = urlWith(selected);
  const month = date.slice(0, 7);
  const calendar = {
    meetings,
    categories,
    projects,
    today,
    dayUrl: (day: string) => url("hari", day),
  };

  return (
    <div className="grid grid-cols-12 items-start gap-4">
      <h1 className="sr-only">Jadwal</h1>
      <Card
        className={cn(
          CARD,
          "order-last col-span-12 gap-0 py-0 xl:order-first xl:col-span-3",
        )}
      >
        <section aria-label="Kalender mini" className="hidden p-4 xl:block">
          <MiniCalendar
            days={grid}
            date={date}
            today={today}
            view={view}
            url={url}
            busy={new Set(meetings.map((meeting) => meeting.date))}
            due={due}
          />
        </section>
        <section className="border-b p-4 xl:border-t">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-muted-foreground uppercase">
              Kategori
            </h2>
            <AddCategory color={COLORS[categories.length % COLORS.length]} />
          </div>
          {categories.length > 0 ? (
            <ul className="grid gap-1">
              {categories.map((category) => {
                const active = category.id === selected;
                return (
                  <li
                    key={category.id}
                    className={cn(
                      "flex items-center rounded-md pr-1 hover:bg-muted",
                      active && "bg-muted",
                    )}
                  >
                    <Link
                      href={urlWith(active ? undefined : category.id)(
                        view,
                        date,
                      )}
                      aria-current={active ? "true" : undefined}
                      title={
                        active ? "Tampilkan semua" : `Saring ${category.name}`
                      }
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <span
                        aria-hidden
                        style={{ backgroundColor: category.color }}
                        className="h-4 w-1 shrink-0 rounded-full"
                      />
                      <span className={cn("truncate", active && "font-medium")}>
                        {category.name}
                      </span>
                    </Link>
                    <EditCategory category={category} />
                    <DeleteCategory category={category} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-muted-foreground">
              Belum ada kategori. Tambah lewat tombol plus di atas.
            </p>
          )}
        </section>
        <section className="p-4">
          <h2 className="mb-2 text-xs font-semibold text-muted-foreground uppercase">
            Mendatang
          </h2>
          {upcoming.length > 0 ? (
            <MeetingList
              meetings={upcoming}
              categories={categories}
              projects={projects}
            />
          ) : (
            <p className="text-muted-foreground">
              Tidak ada meeting terjadwal.
            </p>
          )}
        </section>
      </Card>

      <div className="col-span-12 grid gap-4 xl:col-span-9">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <Step href={url(view, moveDate(view, date, -1))} step={-1} />
            <Step href={url(view, moveDate(view, date, 1))} step={1} />
            <p className="ml-2 text-xl font-medium">
              <Title view={view} date={date} />
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={url(view, today)}
              className={buttonVariants({ variant: "ghost" })}
            >
              Hari ini
            </Link>
            <AddMeeting
              today={today}
              date={date}
              categories={categories}
              categoryId={selected}
              projects={projects}
            />
          </div>
        </div>

        <nav
          aria-label="Tampilan kalender"
          className="grid grid-cols-4 gap-1 rounded-xl border p-1.5"
        >
          {VIEWS.map(({ value, label }) => (
            <Link
              key={value}
              href={url(value, date)}
              aria-current={value === view ? "page" : undefined}
              className={buttonVariants({
                variant: value === view ? "default" : "ghost",
              })}
            >
              {label}
            </Link>
          ))}
        </nav>

        <Card className={cn(CARD, "gap-0 py-0")}>
          {view === "bulan" && (
            <MonthView {...calendar} days={grid} month={month} due={due} />
          )}
          {view === "minggu" && <TimeView {...calendar} days={weekOf(date)} />}
          {view === "hari" && <TimeView {...calendar} days={[date]} />}
          {view === "agenda" && (
            <AgendaView
              {...calendar}
              days={grid.filter((day) => day.startsWith(month))}
              due={due}
            />
          )}
        </Card>
      </div>
    </div>
  );
}

function Step({ href, step }: { href: string; step: 1 | -1 }) {
  return (
    <Link
      href={href}
      aria-label={step === 1 ? "Berikutnya" : "Sebelumnya"}
      className={buttonVariants({ variant: "ghost", size: "icon" })}
    >
      {step === 1 ? <ChevronRight /> : <ChevronLeft />}
    </Link>
  );
}

function Title({ view, date }: { view: View; date: string }) {
  const week = weekOf(date);
  const [start, end] =
    view === "minggu" ? [week[0], week[6]] : [undefined, date];

  return (
    <>
      {start && `${formatDay(start)} - `}
      {view === "minggu" || view === "hari"
        ? formatDay(end)
        : formatDay(end, { month: "long" })}{" "}
      <span className="text-muted-foreground">{end.slice(0, 4)}</span>
    </>
  );
}

function MiniCalendar({
  days,
  date,
  today,
  view,
  url,
  busy,
  due,
}: {
  days: string[];
  date: string;
  today: string;
  view: View;
  url: UrlFor;
  busy: Set<string>;
  due: DueItem[];
}) {
  const month = date.slice(0, 7);
  const list = new Intl.ListFormat("id-ID");

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <p className="font-medium">
          {formatDay(date, { month: "long", year: "numeric" })}
        </p>
        <div className="flex">
          {([-1, 1] as const).map((step) => (
            <Link
              key={step}
              href={url(view, moveDate("bulan", date, step))}
              aria-label={step === 1 ? "Bulan berikutnya" : "Bulan sebelumnya"}
              className={buttonVariants({ variant: "ghost", size: "icon" })}
            >
              {step === 1 ? <ChevronRight /> : <ChevronLeft />}
            </Link>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-7 justify-items-center gap-y-1 text-sm">
        {days.slice(0, 7).map((day) => (
          <span key={day} className="pb-1 text-xs text-muted-foreground">
            {formatDay(day, { weekday: "short" })}
          </span>
        ))}
        {days.map((day) => {
          const dayDue = due.filter((item) => item.date === day);
          const marks = [
            busy.has(day) && "meeting",
            dayDue.some((item) => item.kind === "bill") && "tagihan",
            dayDue.some((item) => item.kind !== "bill") && "utang piutang",
          ].filter((mark) => mark !== false);
          return (
            <Link
              key={day}
              href={url("hari", day)}
              aria-label={`${formatDay(day, { dateStyle: "long" })}${marks.length ? `, ada ${list.format(marks)}` : ""}`}
              aria-current={day === today ? "date" : undefined}
              className={cn(
                "relative grid size-8 place-items-center rounded-md hover:bg-muted",
                !day.startsWith(month) && "text-muted-foreground/60",
                day === date && "ring-1 ring-foreground",
                day === today &&
                  "bg-primary text-primary-foreground hover:bg-primary/80",
              )}
            >
              {Number(day.slice(8))}
              {marks.length > 0 && (
                <span
                  aria-hidden
                  className="absolute bottom-1 size-1 rounded-full bg-current"
                />
              )}
            </Link>
          );
        })}
      </div>
    </>
  );
}
