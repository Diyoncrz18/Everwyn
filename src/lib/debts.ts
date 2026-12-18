import { SOON_DAYS } from "./bills.ts";
import type { Tables } from "./database.types.ts";
import { addDays } from "./dates.ts";
import { formatDay, formatRelativeDay } from "./format.ts";
import { BAD, GOOD, WARN } from "./project-status.ts";

export type Debt = Pick<
  Tables<"debts">,
  "id" | "kind" | "person" | "amount" | "started_on" | "due_on" | "notes"
>;

export type DebtPayment = Pick<
  Tables<"debt_payments">,
  "id" | "debt_id" | "amount" | "paid_on" | "note"
>;

export type DebtBalance = Debt & {
  paid: number;
  left: number;
  payments: DebtPayment[];
};

/** Keys match the database's check constraint. */
export const DEBT_KIND: Record<
  string,
  { label: string; tab: string; prefix: string }
> = {
  payable: { label: "Utang", tab: "utang", prefix: "Utang ke" },
  receivable: { label: "Piutang", tab: "piutang", prefix: "Piutang dari" },
};

/** "Utang ke Andi" or "Piutang dari Rina". */
export const debtTitle = (debt: Pick<Debt, "kind" | "person">) =>
  `${DEBT_KIND[debt.kind]?.prefix} ${debt.person}`;

type Status = "paid" | "late" | "soon" | "later" | "open";

const sum = (rows: { amount: number }[]) =>
  rows.reduce((total, row) => total + row.amount, 0);

/**
 * What is paid and left of each debt, with its payments newest first. Payments
 * come embedded in their debt: one read of all payments stops at 1000 rows.
 */
// shortcut: PostgREST caps each embed at 1000 rows too, so a debt with more than 1000 payments reads short; sum in the database if one gets there.
export const withBalance = (
  debts: (Debt & { debt_payments: DebtPayment[] })[],
): DebtBalance[] =>
  debts.map(({ debt_payments, ...debt }) => {
    const payments = [...debt_payments].sort((a, b) =>
      b.paid_on.localeCompare(a.paid_on),
    );
    const paid = sum(payments);
    return { ...debt, paid, left: debt.amount - paid, payments };
  });

/** By due date, those without one last, then by the day it started. */
export const byDue = (a: Debt, b: Debt) =>
  Number(!a.due_on) - Number(!b.due_on) ||
  (a.due_on ?? "").localeCompare(b.due_on ?? "") ||
  a.started_on.localeCompare(b.started_on);

/** By the last payment, newest first. */
export const byLastPayment = (a: DebtBalance, b: DebtBalance) =>
  (b.payments[0]?.paid_on ?? "").localeCompare(a.payments[0]?.paid_on ?? "");

export function debtStatus(debt: DebtBalance, today: string): Status {
  if (debt.left <= 0) return "paid";
  if (!debt.due_on) return "open";
  if (debt.due_on < today) return "late";
  return debt.due_on <= addDays(today, SOON_DAYS) ? "soon" : "later";
}

export const DEBT_STATUS: Record<Status, { label: string; className: string }> =
  {
    paid: { label: "Lunas", className: GOOD },
    late: { label: "Terlambat", className: BAD },
    soon: { label: "Segera", className: WARN },
    later: { label: "Terjadwal", className: "bg-muted text-foreground" },
    open: {
      label: "Tanpa jatuh tempo",
      className: "bg-muted text-muted-foreground",
    },
  };

/** "Lunas", "Terlambat 4 hari", "Dalam 5 hari", "Jatuh tempo 12 Mar". */
export function debtDueLabel(debt: DebtBalance, today: string) {
  const status = debtStatus(debt, today);
  const date = debt.due_on;
  if (!date || status === "paid") return DEBT_STATUS[status].label;
  if (status === "late")
    return `Terlambat ${(Date.parse(today) - Date.parse(date)) / 86_400_000} hari`;
  if (status === "soon") return formatRelativeDay(date, today);
  const year = date.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric";
  return `Jatuh tempo ${formatDay(date, { day: "numeric", month: "short", year })}`;
}

/** What is still owed both ways, over every debt that is not paid off. */
export function debtSummary(debts: DebtBalance[], today: string) {
  const unpaid = (kind: string) =>
    debts.filter((debt) => debt.kind === kind && debt.left > 0);
  const late = (rows: DebtBalance[]) =>
    rows.filter((debt) => debtStatus(debt, today) === "late").length;
  const left = (rows: DebtBalance[]) =>
    rows.reduce((total, debt) => total + debt.left, 0);
  const payable = unpaid("payable");
  const receivable = unpaid("receivable");
  return {
    payable: left(payable),
    payableCount: payable.length,
    payableLate: late(payable),
    receivable: left(receivable),
    receivableCount: receivable.length,
    receivableLate: late(receivable),
    net: left(receivable) - left(payable),
  };
}
