import { Gem } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { AddAsset } from "@/components/asset-forms";
import { AssetList } from "@/components/asset-list";
import { CARD, DashboardCard } from "@/components/dashboard-card";
import { FilterTabs } from "@/components/filter-tabs";
import { Change } from "@/components/stats";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ASSET_STATUS, summarize } from "@/lib/assets";
import { formatRupiah, toDateString } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Aset | Everwyn" };

const EMPTY: Record<string, string> = {
  owned: "Belum ada aset yang dimiliki.",
  sold: "Belum ada aset yang dijual.",
  gone: "Belum ada aset yang hilang atau rusak.",
  all: "Belum ada aset.",
};

export default function AssetsPage({ searchParams }: PageProps<"/aset">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      {searchParams.then(({ status }) => (
        <Assets status={status} />
      ))}
    </Suspense>
  );
}

async function Assets({ status }: Awaited<PageProps<"/aset">["searchParams"]>) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const { data, error } = await supabase
    .from("assets")
    .select(
      "id, name, category, status, purchased_on, purchase_price, current_value, warranty_until, location, notes",
    )
    .order("name");
  if (error) throw new Error(`Gagal memuat aset: ${error.message}`);

  const today = toDateString(new Date());
  const { count, value, cost, gain, unvalued } = summarize(data);
  // Owned assets are shown first, so "all" lists them by status, then name.
  const selected =
    status === "all"
      ? "all"
      : (Object.keys(ASSET_STATUS).find((key) => key === status) ?? "owned");
  const withStatus = (key: string) => data.filter((row) => row.status === key);
  const assets =
    selected === "all"
      ? Object.keys(ASSET_STATUS).flatMap(withStatus)
      : withStatus(selected);

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-medium">Aset</h1>
      <div className="@container">
        <div className="grid gap-4 @4xl:grid-cols-3">
          <Figure label="Nilai sekarang" value={value}>
            {count} aset dimiliki
            {unvalued > 0 && `, ${unvalued} belum ada nilai`}
          </Figure>
          <Figure label="Harga beli" value={cost} />
          <Figure label="Selisih" value={gain}>
            {cost > 0 ? (
              <Change
                current={cost + gain}
                previous={cost}
                note="dari harga beli"
              />
            ) : (
              "Belum ada harga beli"
            )}
          </Figure>
        </div>
      </div>
      <DashboardCard
        title="Daftar aset"
        icon={Gem}
        action={<AddAsset today={today} />}
        contentClassName="p-0"
      >
        <FilterTabs
          label="Status aset"
          items={[
            ...Object.entries(ASSET_STATUS).map(([key, { label }]) => ({
              label: `${label} (${withStatus(key).length})`,
              href: key === "owned" ? "/aset" : `/aset?status=${key}`,
              active: key === selected,
            })),
            {
              label: `Semua (${data.length})`,
              href: "/aset?status=all",
              active: selected === "all",
            },
          ]}
        />
        {assets.length > 0 ? (
          <AssetList assets={assets} today={today} />
        ) : (
          <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
            {EMPTY[selected]}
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
      <p className="text-2xl font-semibold tabular-nums wrap-anywhere">
        {formatRupiah(value)}
      </p>
      <div className="text-xs text-muted-foreground empty:hidden">
        {children}
      </div>
    </Card>
  );
}
