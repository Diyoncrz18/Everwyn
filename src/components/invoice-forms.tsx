"use client";

import { Plus, Printer, X } from "lucide-react";
import { useState } from "react";

import {
  deleteInvoice,
  payInvoice,
  saveInvoice,
  unpayInvoice,
} from "@/app/(app)/actions";
import { money } from "@/components/bill-forms";
import { FormDialog } from "@/components/form-dialog";
import { AddButton, Field, InputField } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import type { ClientOption } from "@/lib/clients";
import { addDays } from "@/lib/dates";
import { formatRupiah } from "@/lib/format";
import { type Invoice, invoiceTotals } from "@/lib/invoices";

type Controlled = { open: boolean; onOpenChange: (open: boolean) => void };

/** A project to choose from, shown only under its own client. */
export type InvoiceProject = {
  id: string;
  name: string;
  client_id: string | null;
};

const invoiceDialog = {
  action: saveInvoice,
  disablePointerDismissal: true,
  className: "max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-2xl",
};

export function AddInvoice({
  clients,
  projects,
  number,
  today,
}: {
  clients: ClientOption[];
  projects: InvoiceProject[];
  number: string;
  today: string;
}) {
  return (
    <FormDialog
      title="Buat faktur"
      trigger={<AddButton variant="default">Buat faktur</AddButton>}
      {...invoiceDialog}
    >
      <InvoiceFields
        clients={clients}
        projects={projects}
        number={number}
        today={today}
      />
    </FormDialog>
  );
}

export function EditInvoice({
  invoice,
  clients,
  projects,
  ...dialog
}: {
  invoice: Invoice;
  clients: ClientOption[];
  projects: InvoiceProject[];
} & Controlled) {
  return (
    <FormDialog title="Ubah faktur" {...invoiceDialog} {...dialog}>
      <input type="hidden" name="id" value={invoice.id} />
      <InvoiceFields
        invoice={invoice}
        clients={clients}
        projects={projects}
        number={invoice.number}
        today={invoice.issued_on}
      />
    </FormDialog>
  );
}

export function DeleteInvoice({
  invoice,
  ...dialog
}: { invoice: Invoice } & Controlled) {
  return (
    <FormDialog
      title="Hapus faktur?"
      action={deleteInvoice}
      submit={
        <Button type="submit" variant="destructive">
          Hapus
        </Button>
      }
      {...dialog}
    >
      <input type="hidden" name="id" value={invoice.id} />
      <p className="min-w-0 wrap-anywhere text-muted-foreground">
        Faktur {invoice.number} akan dihapus permanen.
        {invoice.status === "paid" && " Pemasukannya tetap ada di Keuangan."}
      </p>
    </FormDialog>
  );
}

export function PayInvoice({
  invoice,
  today,
}: {
  invoice: Invoice;
  today: string;
}) {
  return (
    <FormDialog
      title="Tandai lunas"
      action={payInvoice}
      trigger={
        <Button
          variant="outline"
          size="sm"
          aria-label={`Tandai lunas ${invoice.number}`}
        >
          Tandai lunas
        </Button>
      }
      disablePointerDismissal
    >
      <input type="hidden" name="id" value={invoice.id} />
      <input type="hidden" name="total" value={invoice.total} />
      <p className="min-w-0 wrap-anywhere text-muted-foreground">
        {invoice.number}, total {formatRupiah(invoice.total)}. Dicatat sebagai
        pemasukan kategori Faktur di Keuangan.
      </p>
      <InputField
        label="Tanggal bayar"
        name="paid_on"
        type="date"
        min={invoice.issued_on}
        max={today}
        defaultValue={today}
        required
      />
    </FormDialog>
  );
}

export function UnpayInvoice({
  invoice,
  ...dialog
}: { invoice: Invoice } & Controlled) {
  return (
    <FormDialog
      title="Batalkan lunas?"
      action={unpayInvoice}
      submit={
        <Button type="submit" variant="destructive">
          Batalkan lunas
        </Button>
      }
      {...dialog}
    >
      <input type="hidden" name="id" value={invoice.id} />
      <p className="min-w-0 wrap-anywhere text-muted-foreground">
        Pemasukan {formatRupiah(invoice.total)} dari faktur ini akan dihapus
        dari Keuangan, dan fakturnya kembali ke Terkirim.
      </p>
    </FormDialog>
  );
}

export function PrintInvoice() {
  return (
    <Button variant="outline" size="sm" onClick={() => window.print()}>
      <Printer />
      Cetak atau simpan PDF
    </Button>
  );
}

type Row = {
  key: number;
  description: string;
  quantity: string;
  unit_price: string;
};

const MAX_ITEMS = 50;

const toRow = (
  item: Invoice["items"][number] | undefined,
  key: number,
): Row => ({
  key,
  description: item?.description ?? "",
  quantity: String(item?.quantity ?? 1),
  unit_price: item ? String(item.unit_price) : "",
});

function InvoiceFields({
  invoice,
  clients,
  projects,
  number,
  today,
}: {
  invoice?: Invoice;
  clients: ClientOption[];
  projects: InvoiceProject[];
  number: string;
  today: string;
}) {
  const [clientId, setClientId] = useState(invoice?.client_id ?? "");
  const [projectId, setProjectId] = useState(invoice?.project_id ?? "");
  const [rows, setRows] = useState(() =>
    (invoice?.items ?? [undefined]).map(toRow),
  );
  const [discount, setDiscount] = useState(String(invoice?.discount ?? 0));
  const [taxRate, setTaxRate] = useState(String(invoice?.tax_rate ?? 0));

  const change = (key: number, field: keyof Omit<Row, "key">, value: string) =>
    setRows((all) =>
      all.map((item) =>
        item.key === key ? { ...item, [field]: value } : item,
      ),
    );
  // The preview counts what is typed so far; the server checks it properly.
  const totals = invoiceTotals(
    rows.map((item) => ({
      description: item.description,
      quantity: Number(item.quantity) || 0,
      unit_price: Number(item.unit_price) || 0,
    })),
    Number(discount) || 0,
    Number(taxRate) || 0,
  );
  const ownProjects = projects.filter(
    (project) => clientId && project.client_id === clientId,
  );

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Klien">
          <NativeSelect
            name="client_id"
            value={clientId}
            onChange={(event) => {
              setClientId(event.target.value);
              setProjectId("");
            }}
            className="w-full"
            required
          >
            <NativeSelectOption value="" disabled>
              Pilih klien
            </NativeSelectOption>
            {clients.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Proyek (opsional)">
          <NativeSelect
            name="project_id"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            className="w-full"
          >
            <NativeSelectOption value="">Tanpa proyek</NativeSelectOption>
            {ownProjects.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <InputField
          label="Nomor"
          name="number"
          maxLength={30}
          defaultValue={number}
          required
        />
        <InputField
          label="Tanggal faktur"
          name="issued_on"
          type="date"
          defaultValue={invoice?.issued_on ?? today}
          required
        />
        <InputField
          label="Jatuh tempo"
          name="due_on"
          type="date"
          defaultValue={invoice?.due_on ?? addDays(today, 14)}
          required
        />
      </div>

      <fieldset className="grid min-w-0 gap-2">
        <legend className="mb-2 text-sm font-medium">Item</legend>
        <div
          aria-hidden
          className="hidden grid-cols-[minmax(0,1fr)_5rem_9rem_2rem] gap-2 text-xs text-muted-foreground sm:grid"
        >
          <span>Deskripsi</span>
          <span>Jumlah</span>
          <span>Harga (Rp)</span>
        </div>
        {rows.map((item, index) => (
          <div
            key={item.key}
            className="grid grid-cols-[5rem_minmax(0,1fr)_2rem] gap-2 border-b pb-2 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_5rem_9rem_2rem] sm:border-b-0 sm:pb-0"
          >
            <Input
              name="description"
              aria-label={`Deskripsi item ${index + 1}`}
              placeholder="Deskripsi"
              maxLength={200}
              value={item.description}
              onChange={(event) =>
                change(item.key, "description", event.target.value)
              }
              className="col-span-3 sm:col-span-1"
            />
            <Input
              name="quantity"
              aria-label={`Jumlah item ${index + 1}`}
              type="number"
              inputMode="numeric"
              min={1}
              max={9999}
              step={1}
              value={item.quantity}
              onChange={(event) =>
                change(item.key, "quantity", event.target.value)
              }
            />
            <Input
              name="unit_price"
              aria-label={`Harga item ${index + 1} (Rp, tanpa titik)`}
              placeholder="Harga"
              {...money}
              min={0}
              value={item.unit_price}
              onChange={(event) =>
                change(item.key, "unit_price", event.target.value)
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Hapus item ${index + 1}`}
              disabled={rows.length === 1}
              onClick={() =>
                setRows((all) => all.filter(({ key }) => key !== item.key))
              }
            >
              <X />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="justify-self-start"
          disabled={rows.length >= MAX_ITEMS}
          onClick={() =>
            setRows((all) => [
              ...all,
              toRow(undefined, Math.max(...all.map(({ key }) => key)) + 1),
            ])
          }
        >
          <Plus />
          Tambah item
        </Button>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          label="Diskon (Rp, tanpa titik)"
          name="discount"
          {...money}
          min={0}
          value={discount}
          onChange={(event) => setDiscount(event.target.value)}
        />
        <InputField
          label="Pajak (%)"
          name="tax_rate"
          type="number"
          inputMode="numeric"
          min={0}
          max={100}
          step={1}
          value={taxRate}
          onChange={(event) => setTaxRate(event.target.value)}
        />
      </div>

      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 rounded-lg bg-muted/50 p-3 text-sm tabular-nums">
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd className="text-right wrap-anywhere">
          {formatRupiah(totals.subtotal)}
        </dd>
        <dt className="text-muted-foreground">Diskon</dt>
        <dd className="text-right wrap-anywhere">
          {formatRupiah(Number(discount) || 0)}
        </dd>
        <dt className="text-muted-foreground">Pajak</dt>
        <dd className="text-right wrap-anywhere">{formatRupiah(totals.tax)}</dd>
        <dt className="font-medium">Total</dt>
        <dd className="text-right font-medium wrap-anywhere">
          {formatRupiah(totals.total)}
        </dd>
      </dl>

      <Field label="Catatan (opsional)">
        <textarea
          name="notes"
          rows={3}
          maxLength={1000}
          defaultValue={invoice?.notes ?? ""}
          placeholder="Cara bayar dan nomor rekening"
          className="field-sizing-content max-h-[30svh] min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base font-normal outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
        />
      </Field>
    </>
  );
}
