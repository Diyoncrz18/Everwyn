import { HandCoins } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { CARD, DashboardCard } from "@/components/dashboard-card";
import { AddDebt } from "@/components/debt-forms";
import { DebtList } from "@/components/debt-list";
import { FilterTabs } from "@/components/filter-tabs";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { byDue, byLastPayment, debtSummary, withBalance } from "@/lib/debts";
import { formatRupiah, toDateString } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Utang piutang | Everwyn" };

const EMPTY = {
  utang: "Belum ada utang. Catat uang yang Anda pinjam dari orang lain.",
  piutang:
    "Belum ada piutang. Catat uang yang Anda pinjamkan kepada orang lain.",
  lunas: "Belum ada yang lunas.",
};

export default function DebtsPage({
  searchParams,
}: PageProps<"/utang-piutang">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      <Debts searchParams={searchParams} />
    </Suspense>
  );
}

async function Debts({
  searchParams,
}: Pick<PageProps<"/utang-piutang">, "searchParams">) {
  const { tab } = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const today = toDateString(new Date());
  const [debts, payments] = await Promise.all([
    supabase
      .from("debts")
      .select("id, kind, person, amount, started_on, due_on, notes")
      .order("person"),
    supabase
      .from("debt_payments")
      .select("id, debt_id, amount, paid_on, note")
      .order("created_at", { ascending: false }),
  ]);
  const error = debts.error ?? payments.error;
  if (error) throw new Error(`Gagal memuat utang piutang: ${error.message}`);

  const all = withBalance(debts.data ?? [], payments.data ?? []);
  const summary = debtSummary(all, today);
  const unpaid = (kind: string) =>
    all.filter((debt) => debt.kind === kind && debt.left > 0).sort(byDue);
  const lists = {
    utang: unpaid("payable"),
    piutang: unpaid("receivable"),
    lunas: all.filter((debt) => debt.left <= 0).sort(byLastPayment),
  };
  const shown = tab === "piutang" || tab === "lunas" ? tab : "utang";

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-medium">Utang piutang</h1>
          <p className="text-muted-foreground">
            Uang yang Anda pinjam dan pinjamkan, sampai lunas.
          </p>
        </div>
        <AddDebt today={today} />
      </div>

      <div className="@container">
        <div className="grid gap-4 @4xl:grid-cols-3">
          <Figure label="Utang belum dibayar" value={summary.payable}>
            {summary.payableCount} catatan, {summary.payableLate} terlambat
          </Figure>
          <Figure label="Piutang belum diterima" value={summary.receivable}>
            {summary.receivableCount} catatan, {summary.receivableLate}{" "}
            terlambat
          </Figure>
          <Figure label="Selisih" value={summary.net}>
            Piutang dikurangi utang
          </Figure>
        </div>
      </div>

      <DashboardCard title="Daftar" icon={HandCoins} contentClassName="p-0">
        <FilterTabs
          label="Jenis catatan"
          items={(["utang", "piutang", "lunas"] as const).map((key) => ({
            label: `${key[0].toUpperCase()}${key.slice(1)} (${lists[key].length})`,
            href: `/utang-piutang?tab=${key}`,
            active: key === shown,
          }))}
        />
        {lists[shown].length > 0 ? (
          <DebtList
            debts={lists[shown]}
            today={today}
            showKind={shown === "lunas"}
          />
        ) : (
          <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
            {EMPTY[shown]}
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
