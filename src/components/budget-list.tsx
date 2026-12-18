"use client";

import {
  CircleAlert,
  CircleCheck,
  Pencil,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";

import { DeleteBudget, EditBudget } from "@/components/budget-forms";
import { CardMenu } from "@/components/note-card";
import { TickBar } from "@/components/tick-meter";
import { Badge } from "@/components/ui/badge";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { BUDGET_STATUS, type BudgetRow, percentUsed } from "@/lib/budgets";
import { formatRupiah } from "@/lib/format";

const ICONS = {
  safe: CircleCheck,
  warning: TriangleAlert,
  over: CircleAlert,
};

export function BudgetList({
  rows,
  suggestions,
}: {
  rows: BudgetRow[];
  suggestions: string[];
}) {
  return (
    <ul className="divide-y">
      {rows.map((row) => (
        <BudgetItem key={row.id} row={row} suggestions={suggestions} />
      ))}
    </ul>
  );
}

function BudgetItem({
  row,
  suggestions,
}: {
  row: BudgetRow;
  suggestions: string[];
}) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const { label, className } = BUDGET_STATUS[row.status];
  const Icon = ICONS[row.status];
  const closeDialog = () => setDialog(null);

  return (
    <li className="grid gap-2 px-4 py-4 sm:px-6">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="min-w-0 font-medium wrap-anywhere">{row.category}</h3>
          <Badge className={className}>
            <Icon aria-hidden />
            {label}
          </Badge>
        </div>
        <span className="text-muted-foreground tabular-nums">
          {percentUsed(row.spent, row.amount)}
        </span>
        <CardMenu label={`Menu anggaran ${row.category}`} className="m-0">
          <DropdownMenuItem onClick={() => setDialog("edit")}>
            <Pencil />
            Ubah
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setDialog("delete")}
          >
            <Trash2 />
            Hapus
          </DropdownMenuItem>
        </CardMenu>
      </div>
      {/* Overspent budgets fill the bar. */}
      <TickBar shares={[Math.min(row.share, 1)]} />
      <div className="flex flex-col gap-x-4 text-sm tabular-nums sm:flex-row sm:justify-between">
        <p className="wrap-anywhere">
          {formatRupiah(row.spent)} dari {formatRupiah(row.amount)}
        </p>
        <p className="wrap-anywhere">
          {row.left < 0
            ? `Lewat ${formatRupiah(-row.left)}`
            : `Sisa ${formatRupiah(row.left)}`}
        </p>
      </div>
      <EditBudget
        budget={row}
        suggestions={suggestions}
        open={dialog === "edit"}
        onOpenChange={closeDialog}
      />
      <DeleteBudget
        budget={row}
        open={dialog === "delete"}
        onOpenChange={closeDialog}
      />
    </li>
  );
}
