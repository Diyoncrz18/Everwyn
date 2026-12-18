import type { Tables } from "./database.types.ts";
import { addDays, addMonths } from "./dates.ts";
import { formatDay, formatRelativeDay } from "./format.ts";
import { BAD, WARN } from "./project-status.ts";

export type Bill = Pick<
  Tables<"bills">,
  | "id"
  | "name"
  | "amount"
  | "category"
  | "repeat"
  | "due_day"
  | "next_due_on"
  | "active"
  | "notes"
>;

/** Keys match the database's check constraint. */
export const BILL_REPEAT: Record<string, { label: string }> = {
  monthly: { label: "Bulanan" },
  yearly: { label: "Tahunan" },
};

type Status = "late" | "soon" | "later" | "stopped";

export const SOON_DAYS = 7;

export function billStatus(bill: Bill, today: string): Status {
  if (!bill.active) return "stopped";
  if (bill.next_due_on < today) return "late";
  return bill.next_due_on <= addDays(today, SOON_DAYS) ? "soon" : "later";
}

export const BILL_STATUS: Record<Status, { label: string; className: string }> =
  {
    late: { label: "Terlambat", className: BAD },
    soon: { label: "Segera", className: WARN },
    later: { label: "Terjadwal", className: "bg-muted text-foreground" },
    stopped: { label: "Berhenti", className: "bg-muted text-muted-foreground" },
  };

/** "Terlambat 2 hari", "Dalam 3 hari", "Terjadwal, 12 Mar" or "Berhenti". */
export function dueLabel(bill: Bill, today: string) {
  const status = billStatus(bill, today);
  const date = bill.next_due_on;
  if (status === "late")
    return `Terlambat ${(Date.parse(today) - Date.parse(date)) / 86_400_000} hari`;
  if (status === "soon") return formatRelativeDay(date, today);
  if (status === "stopped") return BILL_STATUS.stopped.label;
  const year = date.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric";
  return `Terjadwal, ${formatDay(date, { day: "numeric", month: "short", year })}`;
}

/**
 * The day a bill falls on. Saved with the date and repeat it already had, it
 * keeps its day, so a bill on the 31st shown on 28 February stays on the 31st.
 * A new repeat starts from the date, so a yearly bill never says 31 February.
 */
export const dueDayFor = (
  next_due_on: string,
  repeat: string,
  saved?: Pick<Bill, "next_due_on" | "due_day" | "repeat">,
) =>
  saved?.next_due_on === next_due_on && saved.repeat === repeat
    ? saved.due_day
    : Number(next_due_on.slice(8));

/** "Bulanan, tiap tanggal 5" or "Tahunan, tiap 12 Maret". */
export const repeatLabel = (bill: Bill) =>
  bill.repeat === "yearly"
    ? `Tahunan, tiap ${bill.due_day} ${formatDay(bill.next_due_on, { month: "long" })}`
    : `Bulanan, tiap tanggal ${bill.due_day}`;

const sum = (rows: { amount: number }[]) =>
  rows.reduce((total, row) => total + row.amount, 0);

/**
 * This month's figures. A bill late by several periods counts once, since
 * paying it moves it on by one period only. `payments` are this month's
 * transactions that point to a bill.
 */
export function billSummary(
  bills: Bill[],
  payments: { amount: number }[],
  today: string,
) {
  const active = bills.filter((bill) => bill.active);
  const nextMonth = `${addMonths(today.slice(0, 7), 1)}-01`;
  const due = active.filter((bill) => bill.next_due_on < nextMonth);
  return {
    unpaid: sum(due),
    unpaidCount: due.length,
    lateCount: active.filter((bill) => bill.next_due_on < today).length,
    paid: sum(payments),
    paidCount: payments.length,
    perMonth: active.reduce(
      (total, bill) =>
        total + (bill.repeat === "yearly" ? bill.amount / 12 : bill.amount),
      0,
    ),
    activeCount: active.length,
  };
}

/** A YYYY-MM-DD day that exists, so "2027-02-30" is not one. */
export const isDate = (value: string) =>
  /^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) &&
  new Date(value).toISOString().startsWith(value);
