"use client";

import {
  CircleAlert,
  CircleCheck,
  FilePen,
  Pencil,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { setInvoiceSent } from "@/app/(app)/actions";
import {
  DeleteInvoice,
  EditInvoice,
  type InvoiceProject,
  PayInvoice,
  PrintInvoice,
  UnpayInvoice,
} from "@/components/invoice-forms";
import { CardMenu, useSave } from "@/components/note-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import type { ClientOption } from "@/lib/clients";
import { formatRupiah } from "@/lib/format";
import {
  INVOICE_STATE,
  type Invoice,
  invoiceState,
  invoiceStateLabel,
} from "@/lib/invoices";

export const INVOICE_ICONS = {
  draft: FilePen,
  sent: Send,
  overdue: CircleAlert,
  paid: CircleCheck,
};

/** An invoice with its client's name, for the list. */
export type InvoiceRow = Invoice & { client: string };

type Options = { clients: ClientOption[]; projects: InvoiceProject[] };

export function InvoiceList({
  invoices,
  today,
  ...options
}: { invoices: InvoiceRow[]; today: string } & Options) {
  return (
    <ul className="divide-y @container">
      {invoices.map((invoice) => (
        <InvoiceItem
          key={invoice.id}
          invoice={invoice}
          today={today}
          {...options}
        />
      ))}
    </ul>
  );
}

/** The invoice's state with its icon, for the list and the detail page. */
export function InvoiceBadge({
  invoice,
  today,
}: {
  invoice: Invoice;
  today: string;
}) {
  const state = invoiceState(invoice, today);
  const Icon = INVOICE_ICONS[state];
  return (
    <Badge className={INVOICE_STATE[state].className}>
      <Icon aria-hidden />
      {invoiceStateLabel(invoice, today)}
    </Badge>
  );
}

/** The detail page's status and buttons, which do not print. */
export function InvoiceActions({
  invoice,
  today,
  ...options
}: { invoice: Invoice; today: string } & Options) {
  const [dialog, setDialog] = useState<"edit" | "unpay" | null>(null);
  const { save, error } = useSave();
  const state = invoiceState(invoice, today);
  const closeDialog = () => setDialog(null);

  return (
    <div className="grid gap-2 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <InvoiceBadge invoice={invoice} today={today} />
        <div className="flex flex-1 flex-wrap justify-end gap-2">
          {state !== "paid" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialog("edit")}
            >
              <Pencil />
              Ubah
            </Button>
          )}
          {state === "draft" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => save(() => setInvoiceSent(invoice.id, true))}
            >
              <Send />
              Tandai terkirim
            </Button>
          )}
          {(state === "sent" || state === "overdue") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => save(() => setInvoiceSent(invoice.id, false))}
            >
              <Undo2 />
              Kembalikan ke draf
            </Button>
          )}
          {state === "paid" ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialog("unpay")}
            >
              <Undo2 />
              Batalkan lunas
            </Button>
          ) : (
            <PayInvoice invoice={invoice} today={today} />
          )}
          <PrintInvoice />
        </div>
      </div>
      <p role="alert" className="text-sm text-destructive empty:hidden">
        {error}
      </p>
      {state === "paid" ? (
        <UnpayInvoice
          invoice={invoice}
          open={dialog === "unpay"}
          onOpenChange={closeDialog}
        />
      ) : (
        <EditInvoice
          invoice={invoice}
          {...options}
          open={dialog === "edit"}
          onOpenChange={closeDialog}
        />
      )}
    </div>
  );
}

function InvoiceItem({
  invoice,
  today,
  clients,
  projects,
}: { invoice: InvoiceRow; today: string } & Options) {
  const [dialog, setDialog] = useState<"edit" | "delete" | "unpay" | null>(
    null,
  );
  const { save, error } = useSave();
  const state = invoiceState(invoice, today);
  const closeDialog = () => setDialog(null);

  return (
    <li className="flex items-start gap-3 px-4 py-4 sm:px-6">
      <div className="grid min-w-0 flex-1 gap-2 @xl:grid-cols-[minmax(0,1fr)_auto] @xl:items-center">
        <h3 className="min-w-0 wrap-anywhere">
          <Link
            href={`/faktur/${invoice.id}`}
            className="font-medium underline-offset-4 hover:underline"
          >
            {invoice.number}
          </Link>
          <span className="text-muted-foreground"> · {invoice.client}</span>
        </h3>
        <p className="tabular-nums wrap-anywhere @xl:text-right">
          {formatRupiah(invoice.total)}
        </p>
        <div>
          <InvoiceBadge invoice={invoice} today={today} />
        </div>
        <div className="@xl:justify-self-end empty:hidden">
          {state === "draft" && (
            <Button
              variant="outline"
              size="sm"
              aria-label={`Tandai terkirim ${invoice.number}`}
              onClick={() => save(() => setInvoiceSent(invoice.id, true))}
            >
              Tandai terkirim
            </Button>
          )}
          {(state === "sent" || state === "overdue") && (
            <PayInvoice invoice={invoice} today={today} />
          )}
        </div>
        <p
          role="alert"
          className="text-sm text-destructive empty:hidden @xl:col-span-2"
        >
          {error}
        </p>
      </div>
      <CardMenu label={`Menu faktur ${invoice.number}`} className="m-0">
        {state !== "paid" && (
          <DropdownMenuItem onClick={() => setDialog("edit")}>
            <Pencil />
            Ubah
          </DropdownMenuItem>
        )}
        {(state === "sent" || state === "overdue") && (
          <DropdownMenuItem
            onClick={() => save(() => setInvoiceSent(invoice.id, false))}
          >
            <Undo2 />
            Kembalikan ke draf
          </DropdownMenuItem>
        )}
        {state === "paid" && (
          <DropdownMenuItem onClick={() => setDialog("unpay")}>
            <Undo2 />
            Batalkan lunas
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          variant="destructive"
          onClick={() => setDialog("delete")}
        >
          <Trash2 />
          Hapus
        </DropdownMenuItem>
      </CardMenu>
      {state !== "paid" && (
        <EditInvoice
          invoice={invoice}
          clients={clients}
          projects={projects}
          open={dialog === "edit"}
          onOpenChange={closeDialog}
        />
      )}
      {state === "paid" && (
        <UnpayInvoice
          invoice={invoice}
          open={dialog === "unpay"}
          onOpenChange={closeDialog}
        />
      )}
      <DeleteInvoice
        invoice={invoice}
        open={dialog === "delete"}
        onOpenChange={closeDialog}
      />
    </li>
  );
}
