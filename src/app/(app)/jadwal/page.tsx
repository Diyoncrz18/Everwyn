import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AgendaView, MonthView, TimeView } from "@/components/calendar-views";
import { CARD } from "@/components/dashboard-card";
import {
  AddCategory,
  AddMeeting,
  DeleteCategory,
  EditCategory,
  MeetingDialog,
  type Category,
  type Meeting,
} from "@/components/forms";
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
import {
  TIME_ZONE,
  formatDateTime,
  formatDay,
  toDateString,
  toLocal,
} from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Jadwal | Everwyn" };

const COLUMNS = "id, title, location, notes, category_id, starts_at, ends_at";
// Default color of each new category in turn, so that they differ.
const COLORS = ["#0d9488", "#2563eb", "#f97316", "#e11d48", "#9333ea"];

type UrlFor = (view: View, date: string) => string;

export default function SchedulePage({ searchParams }: PageProps<"/jadwal">) {
  return (
    <Suspense fallback={<Skeleton className="h-[50rem] w-full" />}>
      <Schedule searchParams={searchParams} />
    </Suspense>
  );
}

/** Splits the timestamps into the app's local date and times. */
function toMeeting(
  {
    starts_at,
    ends_at,
    category_id,
    ...row
  }: Pick<Meeting, "id" | "title" | "location" | "notes"> & {
    starts_at: string;
    ends_at: string;
    category_id: string | null;
  },
  categories: Category[],
): Meeting {
  const { date, time } = toLocal(starts_at);
  return {
    ...row,
    date,
    start: time,
    end: toLocal(ends_at).time,
    category: categories.find(({ id }) => id === category_id),
  };
}

async function Schedule({
  searchParams,
}: Pick<PageProps<"/jadwal">, "searchParams">) {
  const { tampilan, tanggal, kategori } = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const now = new Date();
  const today = toDateString(now);
  const view = parseView(tampilan);
  const date = parseDate(tanggal, today);
  // Every view shows part of this month's whole weeks, as does the mini calendar.
  const grid = monthGrid(date);
  const midnight = (day: string) => `${day} 00:00 ${TIME_ZONE}`;
  const [visible, next, saved] = await Promise.all([
    supabase
      .from("meetings")
      .select(COLUMNS)
      .gte("starts_at", midnight(grid[0]))
      .lt("starts_at", midnight(addDays(grid[grid.length - 1], 1)))
      .order("starts_at"),
    supabase
      .from("meetings")
      .select(COLUMNS)
      .gte("ends_at", now.toISOString())
      .order("starts_at")
      .limit(5),
    supabase.from("meeting_categories").select("id, name, color").order("name"),
  ]);
  const error = visible.error ?? next.error ?? saved.error;
  if (error) throw new Error(`Gagal memuat jadwal: ${error.message}`);

  const categories = saved.data ?? [];
  const selected = categories.find(({ id }) => id === kategori)?.id;
  const meetings = (visible.data ?? [])
    .filter((row) => !selected || row.category_id === selected)
    .map((row) => toMeeting(row, categories));
  const upcoming = next.data ?? [];
  const urlWith =
    (category?: string): UrlFor =>
    (nextView, nextDate) =>
      `/jadwal?tampilan=${nextView}&tanggal=${nextDate}${category ? `&kategori=${category}` : ""}`;
  const url = urlWith(selected);
  const month = date.slice(0, 7);
  const calendar = {
    meetings,
    categories,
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
            <ul className="grid gap-1">
              {upcoming.map((row) => (
                <li key={row.id}>
                  <MeetingDialog
                    meeting={toMeeting(row, categories)}
                    categories={categories}
                    trigger={
                      <button className="flex w-full items-stretch gap-3 rounded-md p-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
                        <span
                          aria-hidden
                          style={{
                            backgroundColor: categories.find(
                              ({ id }) => id === row.category_id,
                            )?.color,
                          }}
                          className="w-1 shrink-0 rounded-full bg-foreground"
                        />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">
                            {row.title}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {formatDateTime(row.starts_at)}
                          </span>
                        </span>
                      </button>
                    }
                  />
                </li>
              ))}
            </ul>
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
            <MonthView {...calendar} days={grid} month={month} />
          )}
          {view === "minggu" && <TimeView {...calendar} days={weekOf(date)} />}
          {view === "hari" && <TimeView {...calendar} days={[date]} />}
          {view === "agenda" && (
            <AgendaView
              {...calendar}
              days={grid.filter((day) => day.startsWith(month))}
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
}: {
  days: string[];
  date: string;
  today: string;
  view: View;
  url: UrlFor;
  busy: Set<string>;
}) {
  const month = date.slice(0, 7);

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
        {days.map((day) => (
          <Link
            key={day}
            href={url("hari", day)}
            aria-label={`${formatDay(day, { dateStyle: "long" })}${busy.has(day) ? ", ada meeting" : ""}`}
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
            {busy.has(day) && (
              <span
                aria-hidden
                className="absolute bottom-1 size-1 rounded-full bg-current"
              />
            )}
          </Link>
        ))}
      </div>
    </>
  );
}
