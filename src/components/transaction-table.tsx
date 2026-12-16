import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";

import {
  DeleteTransaction,
  EditTransaction,
  type ProjectOption,
  type Transaction,
} from "@/components/forms";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDay, formatRupiah } from "@/lib/format";
import { GOOD } from "@/lib/project-status";
import { cn } from "@/lib/utils";

export function TransactionTable({
  transactions,
  today,
  projects,
  showProject = false,
}: {
  transactions: Transaction[];
  today: string;
  projects: ProjectOption[];
  showProject?: boolean;
}) {
  const day = (date: string) =>
    formatDay(date, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: date.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
    });

  return (
    <div className="@container">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="hidden px-6 @xl:table-cell">
              Tanggal
            </TableHead>
            <TableHead className="px-4 @xl:px-6">Kategori</TableHead>
            <TableHead className="px-2 text-right @xl:px-6">Jumlah</TableHead>
            <TableHead className="px-2 text-right @xl:px-6">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((row) => {
            const project =
              showProject && projects.find(({ id }) => id === row.project_id);
            const Direction =
              row.type === "income" ? ArrowDownLeft : ArrowUpRight;
            return (
              <TableRow key={row.id}>
                <TableCell className="hidden px-6 text-muted-foreground @xl:table-cell">
                  {day(row.occurred_on)}
                </TableCell>
                <TableCell className="w-full max-w-0 px-4 py-3 @xl:px-6">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className={cn(
                        "hidden shrink-0 rounded-md p-2 @sm:block",
                        row.type === "income" ? GOOD : "bg-muted",
                      )}
                    >
                      <Direction className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {row.category ?? "Tanpa kategori"}
                      </p>
                      <p className="text-muted-foreground @xl:hidden">
                        {day(row.occurred_on)}
                      </p>
                      <p
                        title={row.note ?? undefined}
                        className="truncate text-muted-foreground"
                      >
                        {row.note}
                      </p>
                      {project && (
                        <Link
                          href={`/proyek/${project.id}`}
                          className="block w-fit max-w-full truncate rounded-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          {project.name}
                        </Link>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell
                  className={cn(
                    "px-2 text-right font-medium tabular-nums @xl:px-6",
                    row.type === "income" && "text-teal-700 dark:text-teal-400",
                  )}
                >
                  {row.type === "income" ? "+" : "-"}
                  {formatRupiah(row.amount)}
                </TableCell>
                <TableCell className="px-2 text-right @xl:px-6">
                  <EditTransaction
                    today={today}
                    projects={projects}
                    transaction={row}
                  />
                  <DeleteTransaction transaction={row} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
