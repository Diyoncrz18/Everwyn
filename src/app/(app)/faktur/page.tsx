import { FileText } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { CARD, DashboardCard } from "@/components/dashboard-card";
import { FilterTabs } from "@/components/filter-tabs";
import { AddInvoice } from "@/components/invoice-forms";
import { InvoiceList, type InvoiceRow } from "@/components/invoice-list";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRupiah, toDateString } from "@/lib/format";
import {
  INVOICE_COLUMNS,
  invoiceSummary,
  nextInvoiceNumber,
} from "@/lib/invoices";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Faktur | Everwyn" };

export default function InvoicesPage({ searchParams }: PageProps<"/faktur">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      {searchParams.then(({ status }) => (
        <Invoices status={status} />
      ))}
    </Suspense>
  );
}

async function Invoices({
  status,
}: Awaited<PageProps<"/faktur">["searchParams"]>) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const [invoiceRows, clientRows, projectRows] = await Promise.all([
    supabase
      .from("invoices")
      .select(`${INVOICE_COLUMNS}, clients(name)`)
      .order("due_on")
      .order("number"),
    supabase.from("clients").select("id, name").order("name"),
    supabase.from("projects").select("id, name, client_id").order("name"),
  ]);
  const error = invoiceRows.error ?? clientRows.error ?? projectRows.error;
  if (error) throw new Error(`Gagal memuat faktur: ${error.message}`);

  const today = toDateString(new Date());
  // The database checks items and computes the totals, so they are never null.
  const all = (invoiceRows.data ?? []).map(({ clients, ...row }) => ({
    ...row,
    client: clients.name,
  })) as InvoiceRow[];
  const clients = clientRows.data ?? [];
  const projects = projectRows.data ?? [];
  const summary = invoiceSummary(all, today);
  const paidTab = status === "paid";
  const unpaid = all.filter((invoice) => invoice.status !== "paid");
  const paid = all
    .filter((invoice) => invoice.status === "paid")
    .sort((a, b) => (b.paid_on ?? "").localeCompare(a.paid_on ?? ""));
  const shown = paidTab ? paid : unpaid;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-medium">Faktur</h1>
          <p className="text-muted-foreground">
            Tagihan untuk klien, dari draf sampai lunas.
          </p>
        </div>
        {clients.length > 0 ? (
          <AddInvoice
            clients={clients}
            projects={projects}
            number={nextInvoiceNumber(
              all.map((invoice) => invoice.number),
              Number(today.slice(0, 4)),
            )}
            today={today}
          />
        ) : (
          <p className="text-muted-foreground">
            Tambahkan klien dulu di halaman{" "}
            <Link
              href="/klien"
              className="text-foreground underline underline-offset-4"
            >
              Klien
            </Link>
            .
          </p>
        )}
      </div>

      <div className="@container">
        <div className="grid gap-4 @4xl:grid-cols-3">
          <Figure label="Belum dibayar" value={formatRupiah(summary.unpaid)}>
            {summary.unpaidCount} faktur
            {summary.overdueCount > 0 &&
              `, ${summary.overdueCount} lewat jatuh tempo`}
          </Figure>
          <Figure
            label="Lunas bulan ini"
            value={formatRupiah(summary.paidThisMonth)}
          >
            {summary.paidThisMonthCount} faktur
          </Figure>
          <Figure label="Draf" value={summary.drafts}>
            Belum dikirim
          </Figure>
        </div>
      </div>

      <DashboardCard
        title="Daftar faktur"
        icon={FileText}
        contentClassName="p-0"
      >
        <FilterTabs
          label="Status faktur"
          items={[
            {
              label: `Belum lunas (${unpaid.length})`,
              href: "/faktur",
              active: !paidTab,
            },
            {
              label: `Lunas (${paid.length})`,
              href: "/faktur?status=paid",
              active: paidTab,
            },
          ]}
        />
        {shown.length > 0 ? (
          <InvoiceList
            invoices={shown}
            today={today}
            clients={clients}
            projects={projects}
          />
        ) : (
          <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
            {paidTab
              ? "Belum ada faktur yang lunas."
              : "Belum ada faktur yang belum lunas. Buat faktur untuk klien, lalu tandai lunas saat dibayar."}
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
  value: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Card className={cn(CARD, "gap-1 px-6")}>
      <p>{label}</p>
      <p className="text-xl font-semibold tabular-nums wrap-anywhere @xs:text-2xl">
        {value}
      </p>
      <div className="text-xs text-muted-foreground empty:hidden">
        {children}
      </div>
    </Card>
  );
}
