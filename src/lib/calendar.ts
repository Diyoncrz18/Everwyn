import { addDays, addMonths } from "./dates.ts";

export const VIEWS = [
  { value: "bulan", label: "Bulan" },
  { value: "minggu", label: "Minggu" },
  { value: "hari", label: "Hari" },
  { value: "agenda", label: "Agenda" },
] as const;
export type View = (typeof VIEWS)[number]["value"];

export const parseView = (value: unknown): View =>
  VIEWS.find((view) => view.value === value)?.value ?? "bulan";

/** Reads a YYYY-MM-DD date from the URL, falling back to today. */
export function parseDate(value: unknown, today: string) {
  if (typeof value !== "string" || !/^20\d\d-\d\d-\d\d$/.test(value)) {
    return today;
  }
  const time = Date.parse(value);
  // The round trip rejects days such as 31 February.
  return !Number.isNaN(time) && addDays(value, 0) === value ? value : today;
}

/** Seven dates from Monday to Sunday around the given date. */
export function weekOf(date: string) {
  const monday = addDays(date, -((new Date(date).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/** Whole weeks, Monday first, covering the month of the given date. */
export function monthGrid(date: string) {
  const month = date.slice(0, 7);
  const lastDay = addDays(`${addMonths(month, 1)}-01`, -1);
  const days: string[] = [];
  let week = weekOf(`${month}-01`);
  while (week[0] <= lastDay) {
    days.push(...week);
    week = weekOf(addDays(week[0], 7));
  }
  return days;
}

/** Date shown after going one step back (-1) or forward (1). */
export function moveDate(view: View, date: string, step: 1 | -1) {
  if (view === "hari") return addDays(date, step);
  if (view === "minggu") return addDays(date, 7 * step);
  return `${addMonths(date.slice(0, 7), step)}-01`;
}

/**
 * Places one day's events, in minutes from midnight and sorted by start, side
 * by side: overlapping events share the width as `lanes` equal columns.
 */
export function layoutDay<T extends { from: number; to: number }>(events: T[]) {
  const placed: (T & { lane: number; lanes: number })[] = [];
  let cluster: typeof placed = [];
  let laneEnds: number[] = [];
  for (const event of events) {
    if (laneEnds.every((end) => end <= event.from)) {
      cluster = [];
      laneEnds = [];
    }
    const free = laneEnds.findIndex((end) => end <= event.from);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = event.to;
    const item = { ...event, lane, lanes: 1 };
    cluster.push(item);
    placed.push(item);
    for (const member of cluster) member.lanes = laneEnds.length;
  }
  return placed;
}
