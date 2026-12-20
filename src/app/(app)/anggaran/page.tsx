import { ChartPie, ChevronLeft, ChevronRight, ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { AddBudget } from "@/components/budget-forms";
import { BudgetList } from "@/components/budget-list";
import { CARD, DashboardCard } from "@/components/dashboard-card";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { budgetUsage, percentUsed, perDayLeft } from "@/lib/budgets";
import { parseMonth } from "@/lib/cashflow";
import { addMonths, daysIn } from "@/lib/dates";
import { formatDay, formatRupiah, toDateString } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Anggaran | Everwyn" };

const SUGGESTION_MONTHS = 12;

export default function BudgetsPage({ searchParams }: PageProps<"/anggaran">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      {searchParams.then(({ bulan }) => (
        <Budgets bulan={bulan} />
      ))}
    </Suspense>
  );
}

async function Budgets({
  bulan,
}: Awaited<PageProps<"/anggaran">["searchParams"]>) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const today = toDateString(new Date());
  const month = parseMonth(bulan, today);
  const current = today.slice(0, 7);
  const [budgets, spending, recent] = await Promise.all([
    supabase.from("budgets").select("id, category, amount").order("category"),
    supabase.rpc("expense_by_category", {
      from_date: `${month}-01`,
      to_date: `${month}-${daysIn(month)}`,
    }),
    supabase.rpc("expense_by_category", {
      from_date: `${addMonths(current, 1 - SUGGESTION_MONTHS)}-01`,
      to_date: today,
    }),
  ]);
  const error = budgets.error ?? spending.error ?? recent.error;
  if (error) throw new Error(`Gagal memuat anggaran: ${error.message}`);

  const saved = budgets.data ?? [];
  const { rows, unbudgeted, summary } = budgetUsage(saved, spending.data ?? []);
  // Categories spent on lately that have no budget yet, most used first.
  const suggestions = budgetUsage(saved, recent.data ?? []).unbudgeted.map(
    ({ category }) => category,
  );
  const perDay = perDayLeft(summary.left, month, today);

  const monthName = formatDay(`${month}-01`, {
    month: "long",
    year: "numeric",
  });
  const arrow = cn(buttonVariants({ variant: "outline", size: "icon" }));

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-medium">Anggaran</h1>
          <p className="text-muted-foreground">
            Batas belanja per kategori, berlaku sama setiap bulan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Bulan" className="flex items-center gap-2">
            <Link
              href={`/anggaran?bulan=${addMonths(month, -1)}`}
              aria-label="Bulan sebelumnya"
              className={arrow}
            >
              <ChevronLeft />
            </Link>
            <span className="min-w-32 text-center font-medium">
              {monthName}
            </span>
            {month === current ? (
              <span aria-hidden className={cn(arrow, "opacity-50")}>
                <ChevronRight />
              </span>
            ) : (
              <Link
                href={`/anggaran?bulan=${addMonths(month, 1)}`}
                aria-label="Bulan berikutnya"
                className={arrow}
              >
                <ChevronRight />
              </Link>
            )}
          </nav>
          <AddBudget suggestions={suggestions} />
        </div>
      </div>

      <div className="@container">
        <div className="grid gap-4 @4xl:grid-cols-3">
          <Figure label="Total anggaran" value={summary.amount}>
            {summary.count} kategori
          </Figure>
          <Figure label="Terpakai" value={summary.spent}>
            {summary.count > 0 &&
              `${percentUsed(summary.spent, summary.amount)} dari anggaran`}
          </Figure>
          <Figure
            label={summary.left < 0 ? "Lewat" : "Sisa"}
            value={Math.abs(summary.left)}
          >
            {summary.left < 0
              ? "Pengeluaran melebihi total anggaran"
              : perDay !== null && `${formatRupiah(perDay)} per hari lagi`}
          </Figure>
        </div>
      </div>

      <DashboardCard
        title="Anggaran per kategori"
        icon={ChartPie}
        contentClassName="p-0"
      >
        {rows.length > 0 ? (
          <BudgetList rows={rows} suggestions={suggestions} />
        ) : (
          <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
            Belum ada anggaran. Mulai dari kategori yang paling sering dipakai.
          </p>
        )}
      </DashboardCard>

      {unbudgeted.length > 0 && (
        <DashboardCard
          title="Pengeluaran tanpa anggaran"
          icon={ReceiptText}
          contentClassName="p-0"
        >
          <ul className="divide-y">
            {unbudgeted.map(({ category, total }) => (
              <li
                key={category}
                className="flex items-center gap-4 px-4 py-3 sm:px-6"
              >
                <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <p className="font-medium wrap-anywhere">{category}</p>
                  <p className="text-muted-foreground tabular-nums wrap-anywhere">
                    {formatRupiah(total)}
                  </p>
                </div>
                <AddBudget suggestions={suggestions} category={category} />
              </li>
            ))}
          </ul>
        </DashboardCard>
      )}
    </div>
  );
}

function Figure({
  label,
  value,
  children,
}: {
  label: string;
  value: number;
  children?: ReactNode;
}) {
  return (
    <Card className={cn(CARD, "gap-1 px-6")}>
      <p>{label}</p>
      <p className="text-xl font-semibold tabular-nums wrap-anywhere @xs:text-2xl">
        {formatRupiah(value)}
      </p>
      <div className="text-xs text-muted-foreground empty:hidden">
        {children}
      </div>
    </Card>
  );
}
