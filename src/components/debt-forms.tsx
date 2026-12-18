"use client";

import { Trash2 } from "lucide-react";

import {
  addDebtPayment,
  deleteDebt,
  deleteDebtPayment,
  saveDebt,
} from "@/app/(app)/actions";
import { money } from "@/components/bill-forms";
import { FormDialog } from "@/components/form-dialog";
import { AddButton, Field, InputField } from "@/components/forms";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { type DebtBalance, type DebtPayment, debtTitle } from "@/lib/debts";
import { formatDay, formatRupiah } from "@/lib/format";

type Controlled = { open: boolean; onOpenChange: (open: boolean) => void };

const debtDialog = {
  action: saveDebt,
  disablePointerDismissal: true,
  className: "max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg",
};

const KIND_OPTIONS = {
  payable: "Utang, saya meminjam",
  receivable: "Piutang, saya meminjamkan",
};

export function AddDebt({ today }: { today: string }) {
  return (
    <FormDialog
      title="Tambah catatan"
      trigger={<AddButton variant="default">Tambah catatan</AddButton>}
      {...debtDialog}
    >
      <DebtFields today={today} />
    </FormDialog>
  );
}

export function EditDebt({
  debt,
  today,
  ...dialog
}: { debt: DebtBalance; today: string } & Controlled) {
  return (
    <FormDialog title="Ubah catatan" {...debtDialog} {...dialog}>
      <input type="hidden" name="id" value={debt.id} />
      <DebtFields debt={debt} today={today} />
    </FormDialog>
  );
}

export function DeleteDebt({
  debt,
  ...dialog
}: { debt: DebtBalance } & Controlled) {
  return (
    <FormDialog
      title="Hapus catatan?"
      action={deleteDebt}
      submit={
        <Button type="submit" variant="destructive">
          Hapus
        </Button>
      }
      {...dialog}
    >
      <input type="hidden" name="id" value={debt.id} />
      <p className="min-w-0 wrap-anywhere text-muted-foreground">
        {debtTitle(debt)} akan dihapus permanen, beserta semua cicilannya.
      </p>
    </FormDialog>
  );
}

export function PayDebt({ debt, today }: { debt: DebtBalance; today: string }) {
  return (
    <FormDialog
      title="Catat cicilan"
      action={addDebtPayment}
      trigger={
        <Button
          variant="outline"
          size="sm"
          aria-label={`Catat cicilan ${debtTitle(debt)}`}
        >
          Catat cicilan
        </Button>
      }
      disablePointerDismissal
    >
      <input type="hidden" name="debt_id" value={debt.id} />
      <input type="hidden" name="left" value={debt.left} />
      <p className="min-w-0 wrap-anywhere text-muted-foreground">
        {debtTitle(debt)}, sisa {formatRupiah(debt.left)}.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          label="Jumlah (Rp, tanpa titik)"
          name="amount"
          defaultValue={debt.left}
          required
          {...money}
          max={debt.left}
        />
        <InputField
          label="Tanggal bayar"
          name="paid_on"
          type="date"
          min={debt.started_on}
          max={today}
          defaultValue={today}
          required
        />
      </div>
      <InputField label="Catatan (opsional)" name="note" maxLength={200} />
      <p className="text-sm text-muted-foreground">
        Tidak dicatat di Keuangan.
      </p>
    </FormDialog>
  );
}

export function DebtHistory({
  debt,
  ...dialog
}: { debt: DebtBalance } & Controlled) {
  return (
    <Dialog {...dialog}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Riwayat cicilan</DialogTitle>
        </DialogHeader>
        <p className="min-w-0 wrap-anywhere text-muted-foreground">
          {debtTitle(debt)}, sudah dibayar {formatRupiah(debt.paid)} dari{" "}
          {formatRupiah(debt.amount)}.
        </p>
        {debt.payments.length > 0 ? (
          <ul className="divide-y border-y">
            {debt.payments.map((payment) => (
              <li key={payment.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="tabular-nums wrap-anywhere">
                    {formatRupiah(payment.amount)}
                  </p>
                  <p className="text-muted-foreground wrap-anywhere">
                    {formatDay(payment.paid_on, { dateStyle: "long" })}
                    {payment.note && `, ${payment.note}`}
                  </p>
                </div>
                <DeletePayment payment={payment} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-4 text-center text-muted-foreground">
            Belum ada cicilan.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DeletePayment({ payment }: { payment: DebtPayment }) {
  const what = `${formatRupiah(payment.amount)} tanggal ${formatDay(payment.paid_on, { dateStyle: "long" })}`;
  return (
    <FormDialog
      title="Hapus cicilan?"
      action={deleteDebtPayment}
      trigger={
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Hapus cicilan ${what}`}
        >
          <Trash2 />
        </Button>
      }
      submit={
        <Button type="submit" variant="destructive">
          Hapus
        </Button>
      }
    >
      <input type="hidden" name="id" value={payment.id} />
      <p className="text-muted-foreground">
        Cicilan {what} akan dihapus, dan sisanya bertambah lagi.
      </p>
    </FormDialog>
  );
}

function DebtFields({ debt, today }: { debt?: DebtBalance; today: string }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Jenis">
          <NativeSelect
            name="kind"
            defaultValue={debt?.kind ?? "payable"}
            className="w-full"
          >
            {Object.entries(KIND_OPTIONS).map(([value, label]) => (
              <NativeSelectOption key={value} value={value}>
                {label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <InputField
          label="Nama orang"
          name="person"
          maxLength={80}
          placeholder="Andi, koperasi kantor"
          defaultValue={debt?.person}
          required
        />
        <InputField
          label="Jumlah (Rp, tanpa titik)"
          name="amount"
          placeholder="500000"
          defaultValue={debt?.amount}
          required
          {...money}
        />
        <InputField
          label="Tanggal pinjam"
          name="started_on"
          type="date"
          max={today}
          defaultValue={debt?.started_on ?? today}
          required
        />
        <InputField
          label="Jatuh tempo (opsional)"
          name="due_on"
          type="date"
          defaultValue={debt?.due_on ?? ""}
        />
      </div>
      <InputField
        label="Catatan (opsional)"
        name="notes"
        maxLength={500}
        defaultValue={debt?.notes ?? ""}
      />
    </>
  );
}
