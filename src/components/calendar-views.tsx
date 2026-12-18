import { HandCoins, Receipt } from "lucide-react";
import Link from "next/link";

import {
  MeetingDialog,
  type Category,
  type Meeting,
  type ProjectOption,
} from "@/components/forms";
import { layoutDay } from "@/lib/calendar";
import { DEBT_KIND } from "@/lib/debts";
import { formatDay, formatRupiah, formatTimes } from "@/lib/format";
import { cn } from "@/lib/utils";

type ViewProps = {
  days: string[];
  meetings: Meeting[];
  categories: Category[];
  projects: ProjectOption[];
  today: string;
  dayUrl: (day: string) => string;
};

/**
 * A due date shown in the month and agenda views: an active bill's next one,
 * with its amount, or an unpaid debt's, with what is left of it.
 */
export type DueItem = {
  id: string;
  kind: "bill" | "payable" | "receivable";
  name: string;
  amount: number;
  date: string;
};

/** "Tagihan", "Utang ke" or "Piutang dari", and where the item is managed. */
const dueLink = ({ kind }: DueItem) =>
  kind === "bill"
    ? { label: "Tagihan", href: "/tagihan", Icon: Receipt }
    : {
        label: DEBT_KIND[kind].prefix,
        href: `/utang-piutang?tab=${DEBT_KIND[kind].tab}`,
        Icon: HandCoins,
      };

const dueAmount = (item: DueItem) =>
  `${item.kind === "bill" ? "" : "Sisa "}${formatRupiah(item.amount)}`;

const CHIP =
  "overflow-hidden rounded-sm border-l-2 border-foreground bg-muted px-1.5 text-left text-xs outline-none hover:bg-foreground/15 focus-visible:ring-3 focus-visible:ring-ring/50";
const MAX_CHIPS = 3;
const HOUR_HEIGHT = 48;
const MIN_MINUTES = 30;

const toMinutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

export function MonthView({
  days,
  meetings,
  categories,
  projects,
  today,
  dayUrl,
  month,
  due,
}: ViewProps & { month: string; due: DueItem[] }) {
  return (
    <div className="grid grid-cols-7">
      {days.slice(0, 7).map((day) => (
        <div
          key={day}
          className="border-b py-2.5 text-center text-xs font-medium text-muted-foreground"
        >
          {formatDay(day, { weekday: "short" })}
        </div>
      ))}
      {days.map((day, index) => {
        const dayMeetings = meetings.filter(({ date }) => date === day);
        const dayDue = due.filter((item) => item.date === day);
        const bills = dayDue.filter((item) => item.kind === "bill").length;
        const counts = [
          [dayMeetings.length, "meeting"],
          [bills, "tagihan"],
          [dayDue.length - bills, "utang piutang"],
        ] as const;
        const items = [...dayMeetings, ...dayDue];
        // One extra row fits when it replaces the "lagi" link.
        const shown =
          items.length > MAX_CHIPS ? items.slice(0, MAX_CHIPS - 1) : items;
        return (
          <div
            key={day}
            className={cn(
              "relative flex min-h-16 min-w-0 flex-col gap-1 p-1.5 sm:min-h-28",
              index % 7 < 6 && "border-r",
              index < days.length - 7 && "border-b",
              !day.startsWith(month) && "bg-muted/40 text-muted-foreground",
            )}
          >
            <Link
              href={dayUrl(day)}
              aria-label={[
                formatDay(day, { dateStyle: "long" }),
                ...counts.flatMap(([n, what]) => (n ? `${n} ${what}` : [])),
              ].join(", ")}
              aria-current={day === today ? "date" : undefined}
              className={cn(
                "grid size-7 place-items-center self-end rounded-md text-sm after:absolute after:inset-0 hover:bg-muted sm:after:hidden",
                day === today &&
                  "bg-primary text-primary-foreground hover:bg-primary/80",
              )}
            >
              {Number(day.slice(8))}
            </Link>
            {items.length > 0 && (
              <span
                aria-hidden
                className="self-end rounded-full bg-muted px-2 text-xs sm:hidden"
              >
                {items.length}
              </span>
            )}
            <div className="hidden gap-1 sm:grid">
              {shown.map((item) =>
                "kind" in item ? (
                  <DueChip key={item.id} item={item} />
                ) : (
                  <MeetingDialog
                    key={item.id}
                    meeting={item}
                    categories={categories}
                    projects={projects}
                    trigger={
                      <button
                        style={{ borderColor: item.category?.color }}
                        className={cn(CHIP, "truncate py-0.5")}
                      >
                        <span className="text-muted-foreground">
                          {item.start.replace(":", ".")}
                        </span>{" "}
                        {item.title}
                      </button>
                    }
                  />
                ),
              )}
              {items.length > shown.length && (
                <Link
                  href={dayUrl(day)}
                  className="px-1.5 text-xs text-muted-foreground hover:underline"
                >
                  {items.length - shown.length} lagi
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Dashed, so a due date does not read as a meeting. */
function DueChip({ item }: { item: DueItem }) {
  const { label, href, Icon } = dueLink(item);
  return (
    <Link
      href={href}
      title={`${label} ${item.name}, ${item.kind === "bill" ? "" : "sisa "}${formatRupiah(item.amount)}`}
      className={cn(
        CHIP,
        "flex items-center gap-1 border border-dashed border-foreground/50 py-0.5",
      )}
    >
      <Icon aria-hidden className="size-3 shrink-0" />
      <span className="truncate">
        {label} {item.name}
      </span>
    </Link>
  );
}

export function TimeView({
  days,
  meetings,
  categories,
  projects,
  today,
  dayUrl,
}: ViewProps) {
  const timed = meetings
    .filter(({ date }) => days.includes(date))
    .map((meeting) => {
      const from = toMinutes(meeting.start);
      // shortcut: a meeting past midnight is cut at the end of its first day, split it when forms allow one
      const end = meeting.end < meeting.start ? 1440 : toMinutes(meeting.end);
      return { meeting, from, to: Math.max(end, from + MIN_MINUTES) };
    });
  // Office hours by default, stretched when a meeting falls outside them.
  const firstHour = Math.min(
    7,
    ...timed.map(({ from }) => Math.floor(from / 60)),
  );
  const lastHour = Math.max(19, ...timed.map(({ to }) => Math.ceil(to / 60)));
  const hours = Array.from(
    { length: lastHour - firstHour },
    (_, index) => firstHour + index,
  );
  const toPixels = (minutes: number) => (minutes / 60) * HOUR_HEIGHT;

  return (
    <div className="overflow-x-auto">
      <div className={cn("flex", days.length > 1 && "min-w-[44rem]")}>
        <div aria-hidden className="w-14 shrink-0 border-r">
          <div className="h-16 border-b" />
          {hours.map((hour) => (
            <div
              key={hour}
              style={{ height: HOUR_HEIGHT }}
              className="pt-1 pr-2 text-right text-xs text-muted-foreground"
            >
              {String(hour).padStart(2, "0")}.00
            </div>
          ))}
        </div>
        {days.map((day) => (
          <div key={day} className="min-w-0 flex-1 border-r last:border-r-0">
            <div className="flex h-16 flex-col items-center justify-center border-b">
              <span className="text-xs text-muted-foreground">
                {formatDay(day, { weekday: "short" })}
              </span>
              <Link
                href={dayUrl(day)}
                aria-label={formatDay(day, { dateStyle: "full" })}
                aria-current={day === today ? "date" : undefined}
                className={cn(
                  "rounded-md px-2 text-lg font-medium hover:bg-muted",
                  day === today &&
                    "bg-primary text-primary-foreground hover:bg-primary/80",
                )}
              >
                {Number(day.slice(8))}
              </Link>
            </div>
            <div
              className="relative"
              style={{
                height: hours.length * HOUR_HEIGHT,
                backgroundImage:
                  "linear-gradient(to bottom, transparent calc(100% - 1px), var(--border) 0)",
                backgroundSize: `100% ${HOUR_HEIGHT}px`,
              }}
            >
              {layoutDay(
                timed.filter(({ meeting }) => meeting.date === day),
              ).map(({ meeting, from, to, lane, lanes }) => (
                <MeetingDialog
                  key={meeting.id}
                  meeting={meeting}
                  categories={categories}
                  projects={projects}
                  trigger={
                    <button
                      className={cn(
                        CHIP,
                        "absolute flex py-0.5",
                        to - from < 45 ? "gap-2" : "flex-col",
                      )}
                      style={{
                        borderColor: meeting.category?.color,
                        top: toPixels(from - firstHour * 60) + 1,
                        height: toPixels(to - from) - 2,
                        left: `calc(${(lane / lanes) * 100}% + 2px)`,
                        width: `calc(${100 / lanes}% - 4px)`,
                      }}
                    >
                      <span className="max-w-full truncate font-medium">
                        {meeting.title}
                      </span>
                      <span className="max-w-full truncate text-muted-foreground">
                        {formatTimes(meeting.start, meeting.end)}
                      </span>
                    </button>
                  }
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AgendaView({
  days,
  meetings,
  categories,
  projects,
  today,
  dayUrl,
  due,
}: ViewProps & { due: DueItem[] }) {
  const busy = days
    .map((day) => ({
      day,
      items: meetings.filter(({ date }) => date === day),
      dayDue: due.filter((item) => item.date === day),
    }))
    .filter(({ items, dayDue }) => items.length + dayDue.length > 0);
  if (busy.length === 0) {
    return (
      <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
        Tidak ada meeting, tagihan, atau utang piutang di bulan ini.
      </p>
    );
  }

  return (
    <ul className="divide-y">
      {busy.map(({ day, items, dayDue }) => (
        <li key={day} className="flex gap-4 p-4">
          <Link
            href={dayUrl(day)}
            aria-label={formatDay(day, { dateStyle: "full" })}
            className={cn(
              "grid size-14 shrink-0 content-center justify-items-center rounded-md border hover:bg-muted",
              day === today &&
                "bg-primary text-primary-foreground hover:bg-primary/80",
            )}
          >
            <span className="text-xs">
              {formatDay(day, { weekday: "short" })}
            </span>
            <span className="text-lg leading-tight font-medium">
              {Number(day.slice(8))}
            </span>
          </Link>
          <ul className="grid min-w-0 flex-1 grid-cols-1 content-center gap-1">
            {items.map((meeting) => (
              <li key={meeting.id}>
                <MeetingDialog
                  meeting={meeting}
                  categories={categories}
                  projects={projects}
                  trigger={
                    <button className="flex w-full flex-wrap items-baseline gap-x-4 rounded-md px-2 py-1.5 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
                      <span
                        aria-hidden
                        style={{ backgroundColor: meeting.category?.color }}
                        className="size-2 shrink-0 self-center rounded-full bg-foreground"
                      />
                      <span className="w-24 shrink-0 text-muted-foreground tabular-nums">
                        {formatTimes(meeting.start, meeting.end)}
                      </span>
                      <span className="min-w-0 truncate font-medium">
                        {meeting.title}
                      </span>
                      <span className="min-w-0 truncate text-muted-foreground">
                        {meeting.location}
                      </span>
                    </button>
                  }
                />
              </li>
            ))}
            {dayDue.map((item) => (
              <li key={item.id}>
                <DueRow item={item} />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function DueRow({ item }: { item: DueItem }) {
  const { label, href, Icon } = dueLink(item);
  return (
    <Link
      href={href}
      className="flex w-full flex-wrap items-baseline gap-x-4 rounded-md px-2 py-1.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Icon
        aria-hidden
        className="size-3.5 shrink-0 self-center text-muted-foreground"
      />
      <span className="w-24 shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate font-medium">{item.name}</span>
      <span className="text-muted-foreground tabular-nums">
        {dueAmount(item)}
      </span>
    </Link>
  );
}
