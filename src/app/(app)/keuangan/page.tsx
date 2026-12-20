import {
  Activity,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  HandCoins,
  ReceiptText,
  Scale,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { CashflowTrend } from "@/components/cashflow-trend";
import { CARD, DashboardCard } from "@/components/dashboard-card";
import { ExpenseCard } from "@/components/expense-card";
import { FilterTabs } from "@/components/filter-tabs";
import { AddTransaction } from "@/components/forms";
import { Change } from "@/components/stats";
import { TickTrend } from "@/components/tick-meter";
import { TransactionTable } from "@/components/transaction-table";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  categoryTotals,
  compareMonths,
  groupDays,
  monthlyTotals,
  parseMonth,
  topCategories,
} from "@/lib/cashflow";
import { addDays, addMonths, daysIn } from "@/lib/dates";
import { formatDay, formatRupiah, toDateString } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Keuangan | Everwyn" };

const TYPES = [
  { value: undefined, label: "Semua" },
  { value: "income", label: "Pemasukan" },
  { value: "expense", label: "Pengeluaran" },
];

const MONTHS = 12;
const TREND_MONTHS = 6;

const nameMonth = (
  month: string,
  options: Intl.DateTimeFormatOptions = { month: "long", year: "numeric" },
) => formatDay(`${month}-01`, options);

export default function FinancePage({ searchParams }: PageProps<"/keuangan">) {
  return (
    <Suspense fallback={<Skeleton className="h-[60rem] w-full" />}>
      {searchParams.then(({ bulan, jenis }) => (
        <Finance bulan={bulan} jenis={jenis} />
      ))}
    </Suspense>
  );
}

async function Finance({
  bulan,
  jenis,
}: Awaited<PageProps<"/keuangan">["searchParams"]>) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const today = toDateString(new Date());
  const month = parseMonth(bulan, today);
  const type = TYPES.find(({ value }) => value === jenis)?.value;
  const end = `${addMonths(month, 1)}-01`;
  // shortcut: the API returns at most 1000 rows, add paging before a month exceeds that
  const [transactions, cashflow, projectRows] = await Promise.all([
    supabase
      .from("transactions")
      .select("id, type, amount, category, note, occurred_on, project_id")
      .gte("occurred_on", `${month}-01`)
      .lt("occurred_on", end)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("daily_cashflow")
      .select("occurred_on, income, expense, transaction_count")
      .gte("occurred_on", `${addMonths(month, 1 - MONTHS)}-01`)
      .lt("occurred_on", end),
    supabase.from("projects").select("id, name").order("name"),
  ]);
  const error = transactions.error ?? cashflow.error ?? projectRows.error;
  if (error) throw new Error(`Gagal memuat keuangan: ${error.message}`);
  const data = transactions.data ?? [];
  const projects = projectRows.data ?? [];

  const { running, current, previous } = compareMonths(
    cashflow.data ?? [],
    month,
    today,
  );
  const months = monthlyTotals(cashflow.data ?? [], month, MONTHS);
  const rows = type ? data.filter((row) => row.type === type) : data;
  const ofType = (wanted: string) => data.filter((row) => row.type === wanted);
  const incomes = topCategories(categoryTotals(ofType("income")), 5);

  const monthName = nameMonth(month);
  const previousMonth = addMonths(month, -1);
  const period = running
    ? `${previous.days === 1 ? "" : "1-"}${formatDay(`${previousMonth}-${String(previous.days).padStart(2, "0")}`)}`
    : nameMonth(previousMonth, { month: "long" });
  const note = `dari ${period}`;

  const toBar = (
    range: string,
    label: string,
    { income, expense }: { income: number; expense: number },
  ) => ({ range, label, income, expense });
  const monthBars = months.map((row) =>
    toBar(nameMonth(row.month), nameMonth(row.month, { month: "short" }), row),
  );
  const dayBars = groupDays(
    Array.from({ length: current.days }, (_, index) => {
      const date = addDays(`${month}-01`, index);
      const row = cashflow.data?.find(
        ({ occurred_on }) => occurred_on === date,
      );
      return { date, income: row?.income ?? 0, expense: row?.expense ?? 0 };
    }),
  ).map((row) =>
    toBar(
      row.from === row.to
        ? formatDay(row.from)
        : `${formatDay(row.from)} - ${formatDay(row.to)}`,
      formatDay(row.from),
      row,
    ),
  );

  const url = (nextMonth: string, nextType = type) =>
    `/keuangan?bulan=${nextMonth}${nextType ? `&jenis=${nextType}` : ""}`;
  const arrow = cn(buttonVariants({ variant: "outline", size: "icon" }));

  return (
    <div className="grid grid-cols-12 items-start gap-4">
      <div className="col-span-12 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-medium">Keuangan</h1>
          <p className="text-muted-foreground">
            {monthName}, dibandingkan dengan {period}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Bulan" className="flex items-center gap-2">
            <Link
              href={url(previousMonth)}
              aria-label="Bulan sebelumnya"
              className={arrow}
            >
              <ChevronLeft />
            </Link>
            <span className="min-w-32 text-center font-medium">
              {monthName}
            </span>
            {running ? (
              <span aria-hidden className={cn(arrow, "opacity-50")}>
                <ChevronRight />
              </span>
            ) : (
              <Link
                href={url(addMonths(month, 1))}
                aria-label="Bulan berikutnya"
                className={arrow}
              >
                <ChevronRight />
              </Link>
            )}
          </nav>
          <AddTransaction today={today} projects={projects} variant="default" />
        </div>
      </div>

      <Card className={cn(CARD, "col-span-12 py-0")}>
        {/* The gaps show the border color, so they divide the cells in any number of columns. */}
        <ul className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-4">
          <Figure
            icon={TrendingUp}
            label="Pemasukan"
            current={current.income}
            previous={previous.income}
            period={period}
            trend={months.map(({ income }) => income)}
          />
          <Figure
            icon={TrendingDown}
            label="Pengeluaran"
            current={current.expense}
            previous={previous.expense}
            period={period}
            trend={months.map(({ expense }) => expense)}
            lowerIsBetter
          />
          <Figure
            icon={Scale}
            label="Selisih"
            current={current.income - current.expense}
            previous={previous.income - previous.expense}
            period={period}
            trend={months.map(({ income, expense }) => income - expense)}
          />
          <Figure
            icon={CalendarDays}
            label="Pengeluaran per hari"
            current={current.expense / current.days}
            previous={previous.expense / previous.days}
            period={period}
            trend={months.map(
              (row) =>
                row.expense /
                (row.month === month ? current.days : daysIn(row.month)),
            )}
            lowerIsBetter
          />
        </ul>
      </Card>

      <DashboardCard
        title="Arus kas"
        icon={Activity}
        className="col-span-12 self-stretch lg:col-span-8"
        contentClassName="flex flex-col justify-between gap-6 p-6"
      >
        <CashflowTrend
          key={month}
          views={[
            {
              label: `${TREND_MONTHS} bulan`,
              bars: monthBars.slice(-TREND_MONTHS),
            },
            { label: `${MONTHS} bulan`, bars: monthBars },
            { label: nameMonth(month, { month: "long" }), bars: dayBars },
          ]}
        />
      </DashboardCard>
      <ExpenseCard
        categories={topCategories(categoryTotals(ofType("expense")))}
        expense={current.expense}
        previous={previous.expense}
        note={note}
        className="col-span-12 self-stretch lg:col-span-4"
      />

      <DashboardCard
        title="Transaksi"
        icon={ReceiptText}
        className="col-span-12 lg:col-span-8"
        contentClassName="p-0"
      >
        <FilterTabs
          label="Jenis transaksi"
          items={TYPES.map(({ value, label }) => ({
            label: `${label} (${value ? ofType(value).length : data.length})`,
            href: url(month, value ?? ""),
            active: value === type,
          }))}
        />
        {rows.length > 0 ? (
          <TransactionTable
            transactions={rows}
            today={today}
            projects={projects}
            showProject
          />
        ) : (
          <Empty>
            Belum ada{" "}
            {type === "income"
              ? "pemasukan"
              : type === "expense"
                ? "pengeluaran"
                : "transaksi"}{" "}
            di {monthName}.
          </Empty>
        )}
      </DashboardCard>
      <DashboardCard
        title="Sumber pemasukan"
        icon={HandCoins}
        className="col-span-12 lg:col-span-4"
        contentClassName="px-6"
      >
        {incomes.length > 0 ? (
          <ul className="grid gap-4 py-2">
            {incomes.map(({ category, total }) => {
              const share = total / current.income;
              return (
                <li key={category} className="grid gap-2">
                  <p className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate">{category}</span>
                    <span className="shrink-0 font-medium tabular-nums">
                      {formatRupiah(total)}
                    </span>
                  </p>
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                    >
                      <span
                        style={{ width: `${share * 100}%` }}
                        className="block h-full rounded-full bg-foreground"
                      />
                    </span>
                    <span className="w-9 text-right text-muted-foreground">
                      {Math.round(share * 100)}%
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>Belum ada pemasukan di {monthName}.</Empty>
        )}
      </DashboardCard>
    </div>
  );
}

function Figure({
  icon: Icon,
  label,
  current,
  previous,
  period,
  trend,
  lowerIsBetter,
}: {
  icon: LucideIcon;
  label: string;
  current: number;
  previous: number;
  period: string;
  trend: number[];
  lowerIsBetter?: boolean;
}) {
  return (
    <li className="@container bg-background">
      <p className="flex items-center gap-2 border-b px-6 py-3 font-medium">
        <Icon aria-hidden className="size-4 text-muted-foreground" />
        {label}
      </p>
      <div className="px-6 py-4">
        <p className="text-xl font-semibold @3xs:text-2xl">
          {formatRupiah(current)}
        </p>
        <div className="flex min-h-8 items-end justify-between gap-3">
          {previous === 0 ? (
            <p className="text-xs text-muted-foreground">
              {formatRupiah(0)} pada {period}
            </p>
          ) : (
            <Change
              current={current}
              previous={previous}
              note={`dari ${period}`}
              lowerIsBetter={lowerIsBetter}
            />
          )}
          <TickTrend
            title={`${label}, ${TREND_MONTHS} bulan terakhir`}
            values={trend.slice(-TREND_MONTHS)}
          />
        </div>
      </div>
    </li>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
      {children}
    </p>
  );
}
