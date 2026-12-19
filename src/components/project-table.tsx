import { FolderGit2 } from "lucide-react";
import Link from "next/link";

import { DeleteProject, EditProject, type Project } from "@/components/forms";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ClientOption } from "@/lib/clients";
import { formatDay, formatRelativeDay, formatRupiah } from "@/lib/format";
import { BAD, PROJECT_STATUS, isLate } from "@/lib/project-status";

export function formatDates({ start_date: start, due_date: end }: Project) {
  const day = (date: string) => formatDay(date, { dateStyle: "medium" });
  if (start && end) return `${day(start)} - ${day(end)}`;
  if (start) return `Mulai ${day(start)}`;
  if (end) return `Sampai ${day(end)}`;
  return "Belum ada tanggal";
}

export function ProjectStatus({ project }: { project: Project }) {
  const status = PROJECT_STATUS[project.status];
  return (
    <Badge className={status?.className}>
      {status?.label ?? project.status}
    </Badge>
  );
}

export function TimeLeft({
  project,
  today,
}: {
  project: Project;
  today: string;
}) {
  if (!project.due_date || project.status === "done") return null;
  return (
    <Badge
      className={isLate(project, today) ? BAD : "bg-muted text-foreground"}
    >
      {formatRelativeDay(project.due_date, today)}
    </Badge>
  );
}

export function RepoLink({ repo }: { repo: string | null }) {
  if (!repo) return null;
  return (
    <a
      href={`https://github.com/${repo}`}
      target="_blank"
      rel="noreferrer"
      className="mt-1 flex w-fit max-w-full items-center gap-1.5 rounded-sm text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <FolderGit2 aria-hidden className="size-3.5 shrink-0" />
      <span className="truncate">{repo}</span>
    </a>
  );
}

/** Pass the balance of each project by id to add a column with it. */
export function ProjectTable({
  projects,
  today,
  balances,
  clients,
  showClient = true,
}: {
  projects: Project[];
  today: string;
  balances?: Map<string | null, number>;
  clients: ClientOption[];
  /** Off on a client's own page, where every row has the same client. */
  showClient?: boolean;
}) {
  return (
    // The columns follow the width of the card, which is narrower on the dashboard.
    <div className="@container">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="px-4 @xl:px-6">Nama</TableHead>
            <TableHead className="px-2 @xl:px-6">Status</TableHead>
            <TableHead className="hidden px-6 @xl:table-cell">
              Sisa waktu
            </TableHead>
            {balances && (
              <TableHead className="hidden px-6 text-right @4xl:table-cell">
                Selisih
              </TableHead>
            )}
            <TableHead className="px-2 text-right @xl:px-6">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.map((project) => {
            const balance = balances?.get(project.id);
            const client =
              showClient && clients.find(({ id }) => id === project.client_id);
            return (
              <TableRow key={project.id}>
                <TableCell className="w-full max-w-0 px-4 py-4 @xl:px-6">
                  <Link
                    href={`/proyek/${project.id}`}
                    title={project.name}
                    className="block w-fit max-w-full truncate rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {project.name}
                  </Link>
                  {client && (
                    <Link
                      href={`/klien/${client.id}`}
                      title={client.name}
                      className="block w-fit max-w-full truncate rounded-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {client.name}
                    </Link>
                  )}
                  <p className="whitespace-normal text-muted-foreground">
                    {formatDates(project)}
                    {isLate(project, today) && (
                      <span className="@xl:hidden">, terlambat</span>
                    )}
                  </p>
                  <RepoLink repo={project.github_repo} />
                </TableCell>
                <TableCell className="px-2 @xl:px-6">
                  <ProjectStatus project={project} />
                </TableCell>
                <TableCell className="hidden px-6 @xl:table-cell">
                  <TimeLeft project={project} today={today} />
                </TableCell>
                {balances && (
                  <TableCell className="hidden px-6 text-right font-medium tabular-nums @4xl:table-cell">
                    {balance === undefined ? "-" : formatRupiah(balance)}
                  </TableCell>
                )}
                <TableCell className="px-2 text-right @xl:px-6">
                  <EditProject project={project} clients={clients} />
                  <DeleteProject project={project} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
