import { Receipt } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { AddBill } from "@/components/bill-forms";
import { BillList } from "@/components/bill-list";
import { CARD, DashboardCard } from "@/components/dashboard-card";
import { FilterTabs } from "@/components/filter-tabs";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { billSummary } from "@/lib/bills";
import { addMonths } from "@/lib/dates";
import { formatRupiah, toDateString } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tagihan | Everwyn" };

export default function BillsPage({ searchParams }: PageProps<"/tagihan">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      {searchParams.then(({ status }) => (
        <Bills status={status} />
      ))}
    </Suspense>
  );
}

async function Bills({
  status,
}: Awaited<PageProps<"/tagihan">["searchParams"]>) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const today = toDateString(new Date());
  const month = today.slice(0, 7);
  const [bills, payments] = await Promise.all([
    supabase
      .from("bills")
      .select(
        "id, name, amount, category, repeat, due_day, next_due_on, active, notes",
      )
      .order("next_due_on")
      .order("name"),
    supabase
      .from("transactions")
      .select("amount")
      .not("bill_id", "is", null)
      .gte("occurred_on", `${month}-01`)
      .lt("occurred_on", `${addMonths(month, 1)}-01`),
  ]);
  const error = bills.error ?? payments.error;
  if (error) throw new Error(`Gagal memuat tagihan: ${error.message}`);

  const all = bills.data ?? [];
  const summary = billSummary(all, payments.data ?? [], today);
  const stopped = status === "stopped";
  const active = all.filter((bill) => bill.active);
  const shown = stopped ? all.filter((bill) => !bill.active) : active;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-medium">Tagihan</h1>
          <p className="text-muted-foreground">
            Tagihan rutin dan langganan. Tandai lunas untuk mencatatnya di
            Keuangan.
          </p>
        </div>
        <AddBill />
      </div>

      <div className="@container">
        <div className="grid gap-4 @4xl:grid-cols-3">
          <Figure label="Belum dibayar bulan ini" value={summary.unpaid}>
            {summary.unpaidCount} tagihan
            {summary.lateCount > 0 && `, ${summary.lateCount} terlambat`}
          </Figure>
          <Figure label="Sudah dibayar bulan ini" value={summary.paid}>
            {summary.paidCount} pembayaran
          </Figure>
          <Figure label="Biaya rutin per bulan" value={summary.perMonth}>
            {summary.activeCount} tagihan aktif
          </Figure>
        </div>
      </div>

      <DashboardCard
        title="Daftar tagihan"
        icon={Receipt}
        contentClassName="p-0"
      >
        <FilterTabs
          label="Status tagihan"
          items={[
            {
              label: `Aktif (${active.length})`,
              href: "/tagihan",
              active: !stopped,
            },
            {
              label: `Berhenti (${all.length - active.length})`,
              href: "/tagihan?status=stopped",
              active: stopped,
            },
          ]}
        />
        {shown.length > 0 ? (
          <BillList bills={shown} today={today} />
        ) : (
          <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
            {stopped
              ? "Belum ada tagihan yang dihentikan."
              : "Belum ada tagihan. Tambahkan tagihan rutin seperti listrik atau internet."}
          </p>
        )}
      </DashboardCard>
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
