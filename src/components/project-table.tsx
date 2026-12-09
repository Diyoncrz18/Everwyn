import { FolderGit2 } from "lucide-react";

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
import { formatDay, formatRelativeDay } from "@/lib/format";
import { BAD, PROJECT_STATUS, isLate } from "@/lib/project-status";

function formatDates({ start_date: start, due_date: end }: Project) {
  const day = (date: string) => formatDay(date, { dateStyle: "medium" });
  if (start && end) return `${day(start)} - ${day(end)}`;
  if (start) return `Mulai ${day(start)}`;
  if (end) return `Sampai ${day(end)}`;
  return "Belum ada tanggal";
}

export function ProjectTable({
  projects,
  today,
}: {
  projects: Project[];
  today: string;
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
            <TableHead className="px-2 text-right @xl:px-6">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.map((project) => {
            const status = PROJECT_STATUS[project.status];
            const late = isLate(project, today);
            return (
              <TableRow key={project.id}>
                <TableCell className="w-full max-w-0 px-4 py-4 @xl:px-6">
                  <p title={project.name} className="truncate font-medium">
                    {project.name}
                  </p>
                  <p className="whitespace-normal text-muted-foreground">
                    {formatDates(project)}
                    {late && <span className="@xl:hidden">, terlambat</span>}
                  </p>
                  {project.github_repo && (
                    <a
                      href={`https://github.com/${project.github_repo}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 flex w-fit max-w-full items-center gap-1.5 rounded-sm text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <FolderGit2 aria-hidden className="size-3.5 shrink-0" />
                      <span className="truncate">{project.github_repo}</span>
                    </a>
                  )}
                </TableCell>
                <TableCell className="px-2 @xl:px-6">
                  <Badge className={status?.className}>
                    {status?.label ?? project.status}
                  </Badge>
                </TableCell>
                <TableCell className="hidden px-6 @xl:table-cell">
                  {project.due_date && project.status !== "done" && (
                    <Badge className={late ? BAD : "bg-muted text-foreground"}>
                      {formatRelativeDay(project.due_date, today)}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="px-2 text-right @xl:px-6">
                  <EditProject project={project} />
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
