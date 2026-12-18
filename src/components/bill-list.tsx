"use client";

import {
  CalendarCheck,
  CircleAlert,
  CirclePause,
  CirclePlay,
  Clock,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState } from "react";

import { setBillActive } from "@/app/(app)/actions";
import { DeleteBill, EditBill, PayBill } from "@/components/bill-forms";
import { CardMenu, useSave } from "@/components/note-card";
import { Badge } from "@/components/ui/badge";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
  BILL_STATUS,
  type Bill,
  billStatus,
  dueLabel,
  repeatLabel,
} from "@/lib/bills";
import { formatRupiah } from "@/lib/format";

const ICONS = {
  late: CircleAlert,
  soon: Clock,
  later: CalendarCheck,
  stopped: CirclePause,
};

export function BillList({ bills, today }: { bills: Bill[]; today: string }) {
  return (
    <ul className="divide-y @container">
      {bills.map((bill) => (
        <BillItem key={bill.id} bill={bill} today={today} />
      ))}
    </ul>
  );
}

function BillItem({ bill, today }: { bill: Bill; today: string }) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const { save, error } = useSave();
  const status = billStatus(bill, today);
  const Icon = ICONS[status];
  const closeDialog = () => setDialog(null);

  return (
    <li className="flex items-start gap-3 px-4 py-4 sm:px-6 @5xl:items-center">
      <div className="grid min-w-0 flex-1 gap-1 @5xl:grid-cols-[minmax(0,1fr)_10rem_13rem_11rem_auto] @5xl:items-center @5xl:gap-4">
        <div className="min-w-0">
          <h3 className="font-medium wrap-anywhere">{bill.name}</h3>
          <p className="text-muted-foreground wrap-anywhere">{bill.category}</p>
        </div>
        <p className="tabular-nums wrap-anywhere @5xl:text-right">
          {formatRupiah(bill.amount)}
        </p>
        <p className="text-muted-foreground">{repeatLabel(bill)}</p>
        <div>
          <Badge className={BILL_STATUS[status].className}>
            <Icon aria-hidden />
            {dueLabel(bill, today)}
          </Badge>
        </div>
        {bill.active && (
          <div className="mt-2 @5xl:mt-0">
            <PayBill bill={bill} today={today} />
          </div>
        )}
        <p role="alert" className="text-sm text-destructive empty:hidden">
          {error}
        </p>
      </div>
      <CardMenu label={`Menu tagihan ${bill.name}`} className="m-0">
        <DropdownMenuItem onClick={() => setDialog("edit")}>
          <Pencil />
          Ubah
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => save(() => setBillActive(bill.id, !bill.active))}
        >
          {bill.active ? <CirclePause /> : <CirclePlay />}
          {bill.active ? "Hentikan" : "Aktifkan lagi"}
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onClick={() => setDialog("delete")}
        >
          <Trash2 />
          Hapus
        </DropdownMenuItem>
      </CardMenu>
      <EditBill
        bill={bill}
        open={dialog === "edit"}
        onOpenChange={closeDialog}
      />
      <DeleteBill
        bill={bill}
        open={dialog === "delete"}
        onOpenChange={closeDialog}
      />
    </li>
  );
}
