import { CalendarDays, ChevronLeft, Contact, ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { CARD, DashboardCard } from "@/components/dashboard-card";
import { AddMeeting, AddTransaction, EditProject } from "@/components/forms";
import { MeetingList } from "@/components/meeting-list";
import { MoneySummary } from "@/components/money-summary";
import {
  ProjectStatus,
  RepoLink,
  TimeLeft,
  formatDates,
} from "@/components/project-table";
import { TransactionTable } from "@/components/transaction-table";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toDateString } from "@/lib/format";
import { MEETING_COLUMNS, toMeeting } from "@/lib/meetings";
import { createClient } from "@/lib/supabase/server";
import { cn, UUID } from "@/lib/utils";

export const metadata: Metadata = { title: "Detail proyek | Everwyn" };

export default function ProjectPage({ params }: PageProps<"/proyek/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      {params.then(({ id }) => (
        <ProjectDetail id={id} />
      ))}
    </Suspense>
  );
}

async function ProjectDetail({
  id,
}: Awaited<PageProps<"/proyek/[id]">["params"]>) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");
  if (!UUID.test(id)) return <NotFound />;

  // shortcut: the API returns at most 1000 rows per list, add paging before a project exceeds that
  const [projectRows, totals, transactions, meetings, categoryRows, clients] =
    await Promise.all([
      supabase
        .from("projects")
        .select(
          "id, name, status, github_repo, start_date, due_date, client_id",
        )
        .order("name"),
      supabase
        .from("project_totals")
        .select("income, expense")
        .eq("project_id", id)
        .maybeSingle(),
      supabase
        .from("transactions")
        .select("id, type, amount, category, note, occurred_on, project_id")
        .eq("project_id", id)
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("meetings")
        .select(MEETING_COLUMNS)
        .eq("project_id", id)
        .order("starts_at"),
      supabase
        .from("meeting_categories")
        .select("id, name, color")
        .order("name"),
      supabase.from("clients").select("id, name").order("name"),
    ]);
  const error =
    projectRows.error ??
    totals.error ??
    transactions.error ??
    meetings.error ??
    categoryRows.error ??
    clients.error;
  if (error) throw new Error(`Gagal memuat proyek: ${error.message}`);

  const projects = projectRows.data ?? [];
  const project = projects.find((row) => row.id === id);
  if (!project) return <NotFound />;

  const now = new Date();
  const today = toDateString(now);
  const categories = categoryRows.data ?? [];
  const clientOptions = clients.data ?? [];
  const client = clientOptions.find(({ id }) => id === project.client_id);
  const meetingRows = meetings.data ?? [];
  const isOver = (row: { ends_at: string }) =>
    Date.parse(row.ends_at) < now.getTime();
  const groups = [
    { title: "Mendatang", rows: meetingRows.filter((row) => !isOver(row)) },
    { title: "Sudah lewat", rows: meetingRows.filter(isOver).reverse() },
  ].filter(({ rows }) => rows.length > 0);

  return (
    <div className="grid gap-4">
      <BackLink />
      <Card
        className={cn(CARD, "flex-row items-start justify-between gap-4 px-6")}
      >
        <div className="min-w-0 space-y-2">
          <h1 className="text-xl font-medium break-words">{project.name}</h1>
          {client && (
            <Link
              href={`/klien/${client.id}`}
              className="flex w-fit max-w-full items-center gap-1.5 rounded-sm text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Contact aria-hidden className="size-3.5 shrink-0" />
              <span className="min-w-0 wrap-anywhere">{client.name}</span>
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
            <ProjectStatus project={project} />
            <TimeLeft project={project} today={today} />
            <span>{formatDates(project)}</span>
          </div>
          <RepoLink repo={project.github_repo} />
        </div>
        <EditProject project={project} clients={clientOptions} />
      </Card>

      <MoneySummary
        income={totals.data?.income ?? 0}
        expense={totals.data?.expense ?? 0}
      />

      <div className="grid grid-cols-12 items-start gap-4">
        <DashboardCard
          title="Transaksi"
          icon={ReceiptText}
          action={
            <AddTransaction today={today} projects={projects} projectId={id} />
          }
          className="col-span-12 lg:col-span-8"
          contentClassName="p-0"
        >
          {transactions.data?.length ? (
            <TransactionTable
              transactions={transactions.data}
              today={today}
              projects={projects}
            />
          ) : (
            <Empty>Belum ada transaksi di proyek ini.</Empty>
          )}
        </DashboardCard>
        <DashboardCard
          title="Meeting"
          icon={CalendarDays}
          action={
            <AddMeeting
              today={today}
              categories={categories}
              projects={projects}
              projectId={id}
            />
          }
          className="col-span-12 lg:col-span-4"
          contentClassName="p-0"
        >
          {groups.length > 0 ? (
            <div className="divide-y">
              {groups.map(({ title, rows }) => (
                <section key={title} className="p-4">
                  <h3 className="mb-2 text-xs font-semibold text-muted-foreground uppercase">
                    {title}
                  </h3>
                  <MeetingList
                    meetings={rows.map((row) => toMeeting(row, categories))}
                    categories={categories}
                    projects={projects}
                    showProject={false}
                  />
                </section>
              ))}
            </div>
          ) : (
            <Empty>Belum ada meeting di proyek ini.</Empty>
          )}
        </DashboardCard>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/proyek"
      className={cn(buttonVariants({ variant: "ghost" }), "justify-self-start")}
    >
      <ChevronLeft />
      Semua proyek
    </Link>
  );
}

function NotFound() {
  return (
    <div className="grid gap-4">
      <BackLink />
      <Card className={cn(CARD, "gap-1 px-6 py-16 text-center")}>
        <h1 className="text-xl font-medium">Proyek tidak ditemukan</h1>
        <p className="text-muted-foreground">
          Proyek ini mungkin sudah dihapus.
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
