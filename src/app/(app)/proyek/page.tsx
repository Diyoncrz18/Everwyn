import { FolderKanban } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DashboardCard } from "@/components/dashboard-card";
import { FilterTabs } from "@/components/filter-tabs";
import { AddProject } from "@/components/forms";
import { ProjectTable } from "@/components/project-table";
import { Skeleton } from "@/components/ui/skeleton";
import { toDateString } from "@/lib/format";
import { PROJECT_STATUS } from "@/lib/project-status";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Proyek | Everwyn" };

export default function ProjectsPage({ searchParams }: PageProps<"/proyek">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      {searchParams.then(({ status }) => (
        <Projects status={status} />
      ))}
    </Suspense>
  );
}

async function Projects({
  status,
}: Awaited<PageProps<"/proyek">["searchParams"]>) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const [rows, totals, clientRows] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, status, github_repo, start_date, due_date, client_id")
      .order("due_date", { nullsFirst: false })
      .order("created_at"),
    supabase.from("project_totals").select("project_id, income, expense"),
    supabase.from("clients").select("id, name").order("name"),
  ]);
  const error = rows.error ?? totals.error ?? clientRows.error;
  if (error) throw new Error(`Gagal memuat proyek: ${error.message}`);
  const data = rows.data ?? [];
  const clients = clientRows.data ?? [];
  const balances = new Map(
    totals.data?.map((row) => [
      row.project_id,
      (row.income ?? 0) - (row.expense ?? 0),
    ]),
  );

  const selected = Object.keys(PROJECT_STATUS).find((key) => key === status);
  const withStatus = (key: string) => data.filter((row) => row.status === key);
  // Finished projects go last, the rest stay in order of due date.
  const projects = selected
    ? withStatus(selected)
    : [...data.filter((row) => row.status !== "done"), ...withStatus("done")];

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-medium">Proyek</h1>
      <DashboardCard
        title="Daftar proyek"
        icon={FolderKanban}
        action={<AddProject status={selected} clients={clients} />}
        contentClassName="p-0"
      >
        <FilterTabs
          label="Status proyek"
          items={[
            {
              label: `Semua (${data.length})`,
              href: "/proyek",
              active: !selected,
            },
            ...Object.entries(PROJECT_STATUS).map(([key, { label }]) => ({
              label: `${label} (${withStatus(key).length})`,
              href: `/proyek?status=${key}`,
              active: key === selected,
            })),
          ]}
        />
        {projects.length > 0 ? (
          <ProjectTable
            projects={projects}
            today={toDateString(new Date())}
            balances={balances}
            clients={clients}
          />
        ) : (
          <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
            {selected
              ? `Tidak ada proyek dengan status ${PROJECT_STATUS[selected].label}.`
              : "Belum ada proyek."}
          </p>
        )}
      </DashboardCard>
    </div>
  );
}
