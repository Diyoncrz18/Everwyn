import { Contact } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { AddClient } from "@/components/client-forms";
import { ClientList } from "@/components/client-list";
import { CARD, DashboardCard } from "@/components/dashboard-card";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { clientStats, clientSummary } from "@/lib/clients";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Klien | Everwyn" };

export default function ClientsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      <Clients />
    </Suspense>
  );
}

async function Clients() {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const [clientRows, projects, totals] = await Promise.all([
    supabase
      .from("clients")
      .select("id, name, company, email, phone, notes")
      .order("name"),
    supabase.from("projects").select("id, client_id, status"),
    supabase.from("project_totals").select("project_id, income"),
  ]);
  const error = clientRows.error ?? projects.error ?? totals.error;
  if (error) throw new Error(`Gagal memuat klien: ${error.message}`);

  const clients = clientRows.data ?? [];
  const stats = clientStats(projects.data ?? [], totals.data ?? []);
  const summary = clientSummary(clients, stats);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-medium">Klien</h1>
          <p className="text-muted-foreground">
            Orang dan perusahaan yang Anda kerjakan proyeknya.
          </p>
        </div>
        <AddClient />
      </div>

      <div className="@container">
        <div className="grid gap-4 @4xl:grid-cols-3">
          <Figure label="Klien" value={summary.clients}>
            {summary.withProjects} dengan proyek
          </Figure>
          <Figure label="Proyek berjalan" value={summary.active}>
            dari {summary.projects} proyek klien
          </Figure>
          <Figure
            label="Pemasukan dari klien"
            value={formatRupiah(summary.income)}
          >
            Dari semua proyek klien
          </Figure>
        </div>
      </div>

      <DashboardCard title="Daftar klien" icon={Contact} contentClassName="p-0">
        {clients.length > 0 ? (
          <ClientList clients={clients} stats={stats} />
        ) : (
          <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
            Belum ada klien. Tambahkan klien, lalu hubungkan dengan proyeknya di
            halaman Proyek.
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
  children: ReactNode;
}) {
  return (
    <Card className={cn(CARD, "gap-1 px-6")}>
      <p>{label}</p>
      <p className="text-xl font-semibold tabular-nums wrap-anywhere @xs:text-2xl">
        {value}
      </p>
      <p className="text-xs text-muted-foreground">{children}</p>
    </Card>
  );
}
