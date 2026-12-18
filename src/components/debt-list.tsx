"use client";

import {
  CalendarCheck,
  CalendarOff,
  CircleAlert,
  CircleCheck,
  Clock,
  History,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState } from "react";

import {
  DebtHistory,
  DeleteDebt,
  EditDebt,
  PayDebt,
} from "@/components/debt-forms";
import { CardMenu } from "@/components/note-card";
import { TickBar } from "@/components/tick-meter";
import { Badge } from "@/components/ui/badge";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { percentUsed } from "@/lib/budgets";
import {
  DEBT_KIND,
  DEBT_STATUS,
  type DebtBalance,
  debtDueLabel,
  debtStatus,
  debtTitle,
} from "@/lib/debts";
import { formatRupiah } from "@/lib/format";

const ICONS = {
  paid: CircleCheck,
  late: CircleAlert,
  soon: Clock,
  later: CalendarCheck,
  open: CalendarOff,
};

export function DebtList({
  debts,
  today,
  showKind,
}: {
  debts: DebtBalance[];
  today: string;
  /** The paid list mixes both kinds, so each row names its own. */
  showKind?: boolean;
}) {
  return (
    <ul className="divide-y @container">
      {debts.map((debt) => (
        <DebtItem key={debt.id} debt={debt} today={today} showKind={showKind} />
      ))}
    </ul>
  );
}

function DebtItem({
  debt,
  today,
  showKind,
}: {
  debt: DebtBalance;
  today: string;
  showKind?: boolean;
}) {
  const [dialog, setDialog] = useState<"edit" | "history" | "delete" | null>(
    null,
  );
  const status = debtStatus(debt, today);
  const Icon = ICONS[status];
  const closeDialog = () => setDialog(null);

  return (
    <li className="flex items-start gap-3 px-4 py-4 sm:px-6">
      <div className="grid min-w-0 flex-1 gap-2 @4xl:grid-cols-[minmax(0,1fr)_17rem_11rem] @4xl:items-center @4xl:gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="min-w-0 font-medium wrap-anywhere">{debt.person}</h3>
            {showKind && (
              <Badge variant="outline">{DEBT_KIND[debt.kind]?.label}</Badge>
            )}
          </div>
          {debt.notes && (
            <p className="text-muted-foreground wrap-anywhere">{debt.notes}</p>
          )}
        </div>
        <div className="grid gap-1 text-sm tabular-nums">
          <p className="wrap-anywhere">
            Sisa {formatRupiah(debt.left)} dari {formatRupiah(debt.amount)}
          </p>
          <TickBar shares={[debt.paid / debt.amount]} />
          <p className="text-muted-foreground">
            {percentUsed(debt.paid, debt.amount)} dibayar
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 @4xl:grid @4xl:justify-items-start">
          <Badge className={DEBT_STATUS[status].className}>
            <Icon aria-hidden />
            {debtDueLabel(debt, today)}
          </Badge>
          {status !== "paid" && <PayDebt debt={debt} today={today} />}
        </div>
      </div>
      <CardMenu label={`Menu ${debtTitle(debt)}`} className="m-0">
        <DropdownMenuItem onClick={() => setDialog("edit")}>
          <Pencil />
          Ubah
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setDialog("history")}>
          <History />
          Riwayat cicilan
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onClick={() => setDialog("delete")}
        >
          <Trash2 />
          Hapus
        </DropdownMenuItem>
      </CardMenu>
      <EditDebt
        debt={debt}
        today={today}
        open={dialog === "edit"}
        onOpenChange={closeDialog}
      />
      <DebtHistory
        debt={debt}
        open={dialog === "history"}
        onOpenChange={closeDialog}
      />
      <DeleteDebt
        debt={debt}
        open={dialog === "delete"}
        onOpenChange={closeDialog}
      />
    </li>
  );
}
