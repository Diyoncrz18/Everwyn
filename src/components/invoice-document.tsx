import Link from "next/link";
import type { ReactNode } from "react";

import type { Client } from "@/lib/clients";
import { formatDay, formatRupiah } from "@/lib/format";
import type { Invoice } from "@/lib/invoices";

const amount = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const LINK = "underline underline-offset-4 print:no-underline";

/**
 * The invoice as the client gets it: dark text on white paper, also in dark
 * mode, and the only thing that prints.
 */
export function InvoiceDocument({
  invoice,
  client,
  project,
  sender,
}: {
  invoice: Invoice;
  client: Pick<Client, "name" | "company" | "email" | "phone">;
  project: { name: string } | null;
  sender: { name: string; email: string };
}) {
  const day = (date: string) => formatDay(date, { dateStyle: "medium" });
  const tax = invoice.total - invoice.subtotal + invoice.discount;

  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-6 text-sm text-zinc-900 shadow-sm sm:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="text-2xl font-semibold tracking-widest">FAKTUR</h1>
        <p className="min-w-0 text-lg font-medium wrap-anywhere">
          {invoice.number}
        </p>
      </header>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 print:grid-cols-2">
        <Part label="Dari">
          <p className="font-medium">{sender.name}</p>
          <p>{sender.email}</p>
        </Part>
        <dl className="grid content-start gap-1 sm:justify-items-end print:justify-items-end">
          <div className="flex flex-wrap gap-x-2">
            <dt className="text-zinc-500">Tanggal</dt>
            <dd>{day(invoice.issued_on)}</dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="text-zinc-500">Jatuh tempo</dt>
            <dd>{day(invoice.due_on)}</dd>
          </div>
        </dl>
        <Part label="Kepada">
          <p className="font-medium">
            <Link href={`/klien/${invoice.client_id}`} className={LINK}>
              {client.name}
            </Link>
          </p>
          {client.company && <p>{client.company}</p>}
          {client.email && <p>{client.email}</p>}
          {client.phone && <p>{client.phone}</p>}
        </Part>
        {project && invoice.project_id && (
          <Part label="Proyek">
            <p>
              <Link href={`/proyek/${invoice.project_id}`} className={LINK}>
                {project.name}
              </Link>
            </p>
          </Part>
        )}
      </div>

      <div className="mt-8 overflow-x-auto print:overflow-visible">
        <table className="w-full min-w-[34rem] border-collapse print:min-w-0">
          <thead>
            <tr className="border-b border-zinc-300 text-left text-zinc-500">
              <th className="py-2 pr-4 font-normal">Deskripsi</th>
              <th className="py-2 pl-4 text-right font-normal">Jumlah</th>
              <th className="py-2 pl-4 text-right font-normal">Harga</th>
              <th className="py-2 pl-4 text-right font-normal">Total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, index) => (
              <tr
                key={index}
                className="break-inside-avoid border-b border-zinc-200"
              >
                <td className="py-2 pr-4 wrap-anywhere">{item.description}</td>
                <td className="py-2 pl-4 text-right tabular-nums">
                  {amount.format(item.quantity)}
                </td>
                <td className="py-2 pl-4 text-right tabular-nums">
                  {amount.format(item.unit_price)}
                </td>
                <td className="py-2 pl-4 text-right tabular-nums">
                  {amount.format(item.quantity * item.unit_price)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="mt-4 ml-auto grid max-w-xs break-inside-avoid grid-cols-[1fr_auto] gap-x-6 gap-y-1 tabular-nums">
        <dt className="text-zinc-500">Subtotal</dt>
        <dd className="text-right">{amount.format(invoice.subtotal)}</dd>
        <dt className="text-zinc-500">Diskon</dt>
        <dd className="text-right">{amount.format(invoice.discount)}</dd>
        <dt className="text-zinc-500">Pajak {invoice.tax_rate}%</dt>
        <dd className="text-right">{amount.format(tax)}</dd>
        <dt className="border-t border-zinc-300 pt-2 font-semibold">Total</dt>
        <dd className="border-t border-zinc-300 pt-2 text-right font-semibold">
          {formatRupiah(invoice.total)}
        </dd>
      </dl>

      {invoice.notes && (
        <div className="mt-8 break-inside-avoid">
          <Part label="Catatan">
            <p className="whitespace-pre-line">{invoice.notes}</p>
          </Part>
        </div>
      )}

      {invoice.status === "paid" && invoice.paid_on && (
        <p className="mt-8 w-fit break-inside-avoid rounded-md border-2 border-teal-700 px-3 py-1 font-semibold tracking-wide text-teal-700">
          LUNAS, dibayar {day(invoice.paid_on)}
        </p>
      )}
    </article>
  );
}

function Part({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-0.5 wrap-anywhere">
      <p className="text-xs tracking-wide text-zinc-500 uppercase">{label}</p>
      {children}
    </div>
  );
}
