import { ChevronLeft, FolderKanban, Pencil, ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { EditClient } from "@/components/client-forms";
import { ContactLinks } from "@/components/client-list";
import { CARD, DashboardCard } from "@/components/dashboard-card";
import { AddProject } from "@/components/forms";
import { MoneySummary } from "@/components/money-summary";
import { ProjectTable } from "@/components/project-table";
import { TransactionTable } from "@/components/transaction-table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toDateString } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn, UUID } from "@/lib/utils";

export const metadata: Metadata = { title: "Detail klien | Everwyn" };

export default function ClientPage({ params }: PageProps<"/klien/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      {params.then(({ id }) => (
        <ClientDetail id={id} />
      ))}
    </Suspense>
  );
}

async function ClientDetail({ id }: { id: string }) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");
  if (!UUID.test(id)) return <NotFound />;

  // shortcut: the API returns at most 1000 rows per list, add paging before a client's transactions exceed that
  const [clientRow, clientRows, projectRows, totals, transactions] =
    await Promise.all([
      supabase
        .from("clients")
        .select("id, name, company, email, phone, notes")
        .eq("id", id)
        .maybeSingle(),
      supabase.from("clients").select("id, name").order("name"),
      supabase
        .from("projects")
        .select(
          "id, name, status, github_repo, start_date, due_date, client_id",
        )
        .order("name"),
      supabase.from("project_totals").select("project_id, income, expense"),
      supabase
        .from("transactions")
        .select(
          "id, type, amount, category, note, occurred_on, project_id, projects!inner(client_id)",
        )
        .eq("projects.client_id", id)
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);
  const error =
    clientRow.error ??
    clientRows.error ??
    projectRows.error ??
    totals.error ??
    transactions.error;
  if (error) throw new Error(`Gagal memuat klien: ${error.message}`);

  const client = clientRow.data;
  if (!client) return <NotFound />;

  const today = toDateString(new Date());
  const clients = clientRows.data ?? [];
  const allProjects = projectRows.data ?? [];
  const projects = allProjects.filter((row) => row.client_id === id);
  const ids = new Set(projects.map((row) => row.id));
  const own = (totals.data ?? []).filter((row) =>
    ids.has(row.project_id ?? ""),
  );
  const sum = (key: "income" | "expense") =>
    own.reduce((total, row) => total + (row[key] ?? 0), 0);
  const balances = new Map(
    own.map((row) => [row.project_id, (row.income ?? 0) - (row.expense ?? 0)]),
  );

  return (
    <div className="grid gap-4">
      <BackLink />
      <Card
        className={cn(CARD, "flex-row items-start justify-between gap-4 px-6")}
      >
        <div className="min-w-0 space-y-2">
          <h1 className="text-xl font-medium wrap-anywhere">{client.name}</h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1 empty:hidden">
            {client.company && (
              <p className="min-w-0 text-muted-foreground wrap-anywhere">
                {client.company}
              </p>
            )}
            <ContactLinks client={client} />
          </div>
          {client.notes && <p className="wrap-anywhere">{client.notes}</p>}
        </div>
        <EditClient
          client={client}
          trigger={
            <Button variant="outline" aria-label={`Ubah klien ${client.name}`}>
              <Pencil />
              Ubah
            </Button>
          }
        />
      </Card>

      <MoneySummary income={sum("income")} expense={sum("expense")} />

      <div className="grid grid-cols-12 items-start gap-4">
        <DashboardCard
          title="Proyek"
          icon={FolderKanban}
          action={<AddProject clients={clients} clientId={id} />}
          className="col-span-12"
          contentClassName="p-0"
        >
          {projects.length > 0 ? (
            <ProjectTable
              projects={projects}
              today={today}
              balances={balances}
              clients={clients}
              showClient={false}
            />
          ) : (
            <Empty>Belum ada proyek untuk klien ini.</Empty>
          )}
        </DashboardCard>
        <DashboardCard
          title="Transaksi"
          icon={ReceiptText}
          className="col-span-12"
          contentClassName="p-0"
        >
          {transactions.data?.length ? (
            <TransactionTable
              transactions={transactions.data}
              today={today}
              projects={allProjects}
              showProject
            />
          ) : (
            <Empty>Belum ada transaksi di proyek klien ini.</Empty>
          )}
        </DashboardCard>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/klien"
      className={cn(buttonVariants({ variant: "ghost" }), "justify-self-start")}
    >
      <ChevronLeft />
      Klien
    </Link>
  );
}

function NotFound() {
  return (
    <div className="grid gap-4">
      <BackLink />
      <Card className={cn(CARD, "gap-1 px-6 py-16 text-center")}>
        <h1 className="text-xl font-medium">Klien tidak ditemukan</h1>
        <p className="text-muted-foreground">
          Klien ini mungkin sudah dihapus.
        </p>
      </Card>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
      {children}
    </p>
  );
}
