import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { CARD } from "@/components/dashboard-card";
import { InvoiceDocument } from "@/components/invoice-document";
import { InvoiceActions } from "@/components/invoice-list";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toDateString } from "@/lib/format";
import { INVOICE_COLUMNS, type Invoice } from "@/lib/invoices";
import { displayName } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { cn, UUID } from "@/lib/utils";

export const metadata: Metadata = { title: "Detail faktur | Everwyn" };

export default function InvoicePage({ params }: PageProps<"/faktur/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      {params.then(({ id }) => (
        <InvoiceDetail id={id} />
      ))}
    </Suspense>
  );
}

async function InvoiceDetail({ id }: { id: string }) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");
  if (!UUID.test(id)) return <NotFound />;

  const [invoiceRow, clientRows, projectRows] = await Promise.all([
    supabase
      .from("invoices")
      .select(
        `${INVOICE_COLUMNS}, clients(name, company, email, phone), projects(name)`,
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("clients").select("id, name").order("name"),
    supabase.from("projects").select("id, name, client_id").order("name"),
  ]);
  const error = invoiceRow.error ?? clientRows.error ?? projectRows.error;
  if (error) throw new Error(`Gagal memuat faktur: ${error.message}`);
  if (!invoiceRow.data) return <NotFound />;

  const { clients: client, projects: project, ...row } = invoiceRow.data;
  // The database checks items and computes the totals, so they are never null.
  const invoice = row as Invoice;
  const { email = "", user_metadata } = auth.claims;

  return (
    <div className="grid grid-cols-1 gap-4">
      <BackLink />
      <InvoiceActions
        invoice={invoice}
        today={toDateString(new Date())}
        clients={clientRows.data ?? []}
        projects={projectRows.data ?? []}
      />
      <InvoiceDocument
        invoice={invoice}
        client={client}
        project={project}
        sender={{ name: displayName(user_metadata, email), email }}
      />
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/faktur"
      className={cn(
        buttonVariants({ variant: "ghost" }),
        "justify-self-start print:hidden",
      )}
    >
      <ChevronLeft />
      Faktur
    </Link>
  );
}

function NotFound() {
  return (
    <div className="grid grid-cols-1 gap-4">
      <BackLink />
      <Card className={cn(CARD, "gap-1 px-6 py-16 text-center")}>
        <h1 className="text-xl font-medium">Faktur tidak ditemukan</h1>
        <p className="text-muted-foreground">
          Faktur ini mungkin sudah dihapus.
        </p>
      </Card>
    </div>
  );
}
