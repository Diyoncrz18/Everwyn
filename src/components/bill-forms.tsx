"use client";

import { deleteBill, payBill, saveBill } from "@/app/(app)/actions";
import { FormDialog } from "@/components/form-dialog";
import { AddButton, Field, InputField } from "@/components/forms";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { BILL_REPEAT, type Bill } from "@/lib/bills";
import { formatDay } from "@/lib/format";

type Controlled = { open: boolean; onOpenChange: (open: boolean) => void };

const billDialog = {
  action: saveBill,
  disablePointerDismissal: true,
  className: "max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg",
};

export const money = {
  type: "number",
  inputMode: "numeric",
  min: 1,
  max: 999_999_999_999,
  step: 1,
} as const;

export function AddBill() {
  return (
    <FormDialog
      title="Tambah tagihan"
      trigger={<AddButton variant="default">Tambah tagihan</AddButton>}
      {...billDialog}
    >
      <BillFields />
    </FormDialog>
  );
}

export function EditBill({ bill, ...dialog }: { bill: Bill } & Controlled) {
  return (
    <FormDialog title="Ubah tagihan" {...billDialog} {...dialog}>
      <input type="hidden" name="id" value={bill.id} />
      <BillFields bill={bill} />
    </FormDialog>
  );
}

export function DeleteBill({ bill, ...dialog }: { bill: Bill } & Controlled) {
  return (
    <FormDialog
      title="Hapus tagihan?"
      action={deleteBill}
      submit={
        <Button type="submit" variant="destructive">
          Hapus
        </Button>
      }
      {...dialog}
    >
      <input type="hidden" name="id" value={bill.id} />
      <p className="min-w-0 wrap-anywhere text-muted-foreground">
        {bill.name} akan dihapus permanen. Pembayarannya tetap ada di Keuangan.
        {bill.active && " Kalau ingin menyimpan riwayatnya, pakai Hentikan."}
      </p>
    </FormDialog>
  );
}

export function PayBill({ bill, today }: { bill: Bill; today: string }) {
  return (
    <FormDialog
      title="Tandai lunas"
      action={payBill}
      trigger={
        <Button
          variant="outline"
          size="sm"
          aria-label={`Tandai lunas ${bill.name}`}
        >
          Tandai lunas
        </Button>
      }
      disablePointerDismissal
    >
      <input type="hidden" name="id" value={bill.id} />
      <input type="hidden" name="due" value={bill.next_due_on} />
      <p className="min-w-0 wrap-anywhere text-muted-foreground">
        {bill.name}, jatuh tempo{" "}
        {formatDay(bill.next_due_on, { dateStyle: "long" })}.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          label="Jumlah dibayar (Rp, tanpa titik)"
          name="amount"
          defaultValue={bill.amount}
          required
          {...money}
        />
        <InputField
          label="Tanggal bayar"
          name="paid_on"
          type="date"
          max={today}
          defaultValue={today}
          required
        />
      </div>
      <p className="min-w-0 text-sm wrap-anywhere text-muted-foreground">
        Dicatat sebagai pengeluaran kategori {bill.category} di Keuangan.
      </p>
    </FormDialog>
  );
}

function BillFields({ bill }: { bill?: Bill }) {
  return (
    <>
      <InputField
        label="Nama"
        name="name"
        maxLength={80}
        placeholder="Listrik, internet, sewa"
        defaultValue={bill?.name}
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          label="Jumlah (Rp, tanpa titik)"
          name="amount"
          placeholder="350000"
          defaultValue={bill?.amount}
          required
          {...money}
        />
        <InputField
          label="Kategori"
          name="category"
          maxLength={60}
          defaultValue={bill?.category ?? "Tagihan"}
        />
        <Field label="Berulang">
          <NativeSelect
            name="repeat"
            defaultValue={bill?.repeat ?? "monthly"}
            className="w-full"
          >
            {Object.entries(BILL_REPEAT).map(([value, { label }]) => (
              <NativeSelectOption key={value} value={value}>
                {label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <InputField
          label="Jatuh tempo berikutnya"
          name="next_due_on"
          type="date"
          defaultValue={bill?.next_due_on}
          required
        />
      </div>
      <InputField
        label="Catatan (opsional)"
        name="notes"
        maxLength={500}
        defaultValue={bill?.notes ?? ""}
      />
    </>
  );
}
