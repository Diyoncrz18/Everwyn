import { ChevronLeft, ChevronRight, ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { CARD, DashboardCard } from "@/components/dashboard-card";
import { FilterTabs } from "@/components/filter-tabs";
import { AddTransaction } from "@/components/forms";
import { TransactionTable } from "@/components/transaction-table";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { parseMonth } from "@/lib/cashflow";
import { addMonths } from "@/lib/dates";
import { formatDay, formatRupiah, toDateString } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Keuangan | Everwyn" };

const TYPES = [
  { value: undefined, label: "Semua" },
  { value: "income", label: "Pemasukan" },
  { value: "expense", label: "Pengeluaran" },
];

export default function FinancePage({ searchParams }: PageProps<"/keuangan">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      <Finance searchParams={searchParams} />
    </Suspense>
  );
}

async function Finance({
  searchParams,
}: Pick<PageProps<"/keuangan">, "searchParams">) {
  const { bulan, jenis } = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const today = toDateString(new Date());
  const month = parseMonth(bulan, today);
  const type = TYPES.find(({ value }) => value === jenis)?.value;
  // shortcut: the API returns at most 1000 rows, add paging before a month exceeds that
  const [transactions, projectList] = await Promise.all([
    supabase
      .from("transactions")
      .select("id, type, amount, category, note, occurred_on, project_id")
      .gte("occurred_on", `${month}-01`)
      .lt("occurred_on", `${addMonths(month, 1)}-01`)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("projects").select("id, name").order("name"),
  ]);
  const error = transactions.error ?? projectList.error;
  if (error) throw new Error(`Gagal memuat transaksi: ${error.message}`);

  const data = transactions.data ?? [];
  const projects = projectList.data ?? [];

  const total = (wanted: string) =>
    data
      .filter((row) => row.type === wanted)
      .reduce((sum, row) => sum + row.amount, 0);
  const income = total("income");
  const expense = total("expense");
  const rows = type ? data.filter((row) => row.type === type) : data;
  const monthName = formatDay(`${month}-01`, {
    month: "long",
    year: "numeric",
  });
  const url = (nextMonth: string, nextType = type) =>
    `/keuangan?bulan=${nextMonth}${nextType ? `&jenis=${nextType}` : ""}`;
  const arrow = cn(buttonVariants({ variant: "outline", size: "icon" }));

  return (
    <div className="grid grid-cols-12 gap-4">
      <div className="col-span-12 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-medium">Keuangan</h1>
        <nav aria-label="Bulan" className="flex items-center gap-2">
          <Link
            href={url(addMonths(month, -1))}
            aria-label="Bulan sebelumnya"
            className={arrow}
          >
            <ChevronLeft />
          </Link>
          <span className="min-w-36 text-center font-medium">{monthName}</span>
          {month < today.slice(0, 7) ? (
            <Link
              href={url(addMonths(month, 1))}
              aria-label="Bulan berikutnya"
              className={arrow}
            >
              <ChevronRight />
            </Link>
          ) : (
            <span aria-hidden className={cn(arrow, "opacity-50")}>
              <ChevronRight />
            </span>
          )}
        </nav>
      </div>

      {[
        { label: "Pemasukan", value: income },
        { label: "Pengeluaran", value: expense },
        { label: "Selisih", value: income - expense },
      ].map(({ label, value }) => (
        <Card
          key={label}
          className={cn(CARD, "col-span-12 gap-1 px-6 sm:col-span-4")}
        >
          <p>{label}</p>
          <p className="text-2xl font-semibold">{formatRupiah(value)}</p>
        </Card>
      ))}

      <DashboardCard
        title="Transaksi"
        icon={ReceiptText}
        action={<AddTransaction today={today} projects={projects} />}
        className="col-span-12"
        contentClassName="p-0"
      >
        <FilterTabs
          label="Jenis transaksi"
          items={TYPES.map(({ value, label }) => ({
            label,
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
          <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
            Belum ada{" "}
            {type === "income"
              ? "pemasukan"
              : type === "expense"
                ? "pengeluaran"
                : "transaksi"}{" "}
            di {monthName}.
          </p>
        )}
      </DashboardCard>
    </div>
  );
}
