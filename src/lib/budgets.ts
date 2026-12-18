import type { Tables } from "./database.types.ts";
import { daysIn } from "./dates.ts";
import { BAD, GOOD, WARN } from "./project-status.ts";

export type Budget = Pick<Tables<"budgets">, "id" | "category" | "amount">;

type Spending = { category: string; total: number };
type Status = "safe" | "warning" | "over";

/** Transaction categories are free text, so "makan" and " Makan " are one. */
export const categoryKey = (name: string) => name.trim().toLowerCase();

const UNCATEGORIZED = categoryKey("Tanpa kategori");

export const WARNING_SHARE = 0.8;

export function budgetStatus(spent: number, amount: number): Status {
  if (spent > amount) return "over";
  return spent >= amount * WARNING_SHARE ? "warning" : "safe";
}

export const BUDGET_STATUS: Record<
  Status,
  { label: string; className: string }
> = {
  safe: { label: "Aman", className: GOOD },
  warning: { label: "Hampir habis", className: WARN },
  over: { label: "Lewat", className: BAD },
};

export type BudgetRow = Budget & {
  spent: number;
  left: number;
  share: number;
  status: Status;
};

/**
 * Joins the budgets with expense_by_category's totals for one month. Spending
 * in a category without a budget is grouped under its most used spelling.
 */
export function budgetUsage(budgets: Budget[], spending: Spending[]) {
  const spentBy = new Map<string, number>();
  const spellings = new Map<string, Spending>();
  for (const { category, total } of spending) {
    const key = categoryKey(category);
    spentBy.set(key, (spentBy.get(key) ?? 0) + total);
    if (total > (spellings.get(key)?.total ?? -Infinity))
      spellings.set(key, { category, total });
  }

  const rows: BudgetRow[] = budgets
    .map((budget) => {
      const spent = spentBy.get(categoryKey(budget.category)) ?? 0;
      return {
        ...budget,
        spent,
        left: budget.amount - spent,
        // The database keeps every amount above 0.
        share: spent / budget.amount,
        status: budgetStatus(spent, budget.amount),
      };
    })
    .sort(
      (a, b) => b.share - a.share || a.category.localeCompare(b.category, "id"),
    );

  const budgeted = new Set(
    budgets.map((budget) => categoryKey(budget.category)),
  );
  const unbudgeted = Array.from(spellings)
    .filter(([key]) => key !== UNCATEGORIZED && !budgeted.has(key))
    .map(([key, { category }]) => ({ category, total: spentBy.get(key)! }))
    .sort(
      (a, b) => b.total - a.total || a.category.localeCompare(b.category, "id"),
    );

  const amount = budgets.reduce((sum, budget) => sum + budget.amount, 0);
  const spent = rows.reduce((sum, row) => sum + row.spent, 0);
  return {
    rows,
    unbudgeted,
    summary: { count: budgets.length, amount, spent, left: amount - spent },
  };
}

/**
 * Rupiah typed as a plain whole number like "2000000", else null. Number()
 * alone would take "500.000" as 500 and "2e6" as 2000000.
 */
export const parseAmount = (value: string) =>
  /^\d{1,12}$/.test(value) && Number(value) > 0 ? Number(value) : null;

const percent = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 1,
  roundingMode: "floor",
});

/** "79,9%", rounded down so it never reads as the next status. */
export const percentUsed = (spent: number, amount: number) =>
  `${percent.format(amount > 0 ? (spent * 100) / amount : 0)}%`;

/** What can still be spent each day of the current month, today included. */
export function perDayLeft(left: number, month: string, today: string) {
  if (month !== today.slice(0, 7) || left <= 0) return null;
  return left / (daysIn(month) - Number(today.slice(8)) + 1);
}
