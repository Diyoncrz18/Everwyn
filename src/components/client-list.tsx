"use client";

import { Mail, Pencil, Phone, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { DeleteClient, EditClient } from "@/components/client-forms";
import { CardMenu } from "@/components/note-card";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { type Client, type ClientStats, telHref } from "@/lib/clients";
import { formatRupiah } from "@/lib/format";

const LINK =
  "flex w-fit max-w-full items-center gap-1.5 rounded-sm text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50";

/** The client's email and phone, each opening the matching app. */
export function ContactLinks({
  client,
}: {
  client: Pick<Client, "email" | "phone">;
}) {
  return (
    <>
      {client.email && (
        <a href={`mailto:${client.email}`} className={LINK}>
          <Mail aria-hidden className="size-3.5 shrink-0" />
          <span className="min-w-0 wrap-anywhere">{client.email}</span>
        </a>
      )}
      {client.phone && (
        <a href={telHref(client.phone)} className={LINK}>
          <Phone aria-hidden className="size-3.5 shrink-0" />
          <span className="min-w-0 wrap-anywhere">{client.phone}</span>
        </a>
      )}
    </>
  );
}

export function ClientList({
  clients,
  stats,
}: {
  clients: Client[];
  stats: Map<string, ClientStats>;
}) {
  return (
    <ul className="divide-y @container">
      {clients.map((client) => (
        <ClientItem
          key={client.id}
          client={client}
          stats={stats.get(client.id)}
        />
      ))}
    </ul>
  );
}

function ClientItem({
  client,
  stats,
}: {
  client: Client;
  stats?: ClientStats;
}) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const closeDialog = () => setDialog(null);

  return (
    <li className="flex items-start gap-3 px-4 py-4 sm:px-6">
      <div className="grid min-w-0 flex-1 gap-2 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_12rem] @4xl:items-center @4xl:gap-6">
        <div className="min-w-0">
          <h3 className="font-medium wrap-anywhere">
            <Link
              href={`/klien/${client.id}`}
              className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {client.name}
            </Link>
          </h3>
          {client.company && (
            <p className="text-muted-foreground wrap-anywhere">
              {client.company}
            </p>
          )}
        </div>
        {/* Kept when empty on wide screens, so the columns stay aligned. */}
        <div className="grid min-w-0 gap-1 empty:hidden @4xl:empty:block">
          <ContactLinks client={client} />
        </div>
        <div className="text-sm tabular-nums">
          <p>
            {stats
              ? `${stats.projects} proyek, ${stats.active} berjalan`
              : "Belum ada proyek"}
          </p>
          {stats && (
            <p className="text-muted-foreground wrap-anywhere">
              {formatRupiah(stats.income)}
            </p>
          )}
        </div>
      </div>
      <CardMenu label={`Menu ${client.name}`} className="m-0">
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
      <EditClient
        client={client}
        open={dialog === "edit"}
        onOpenChange={closeDialog}
      />
      <DeleteClient
        client={client}
        open={dialog === "delete"}
        onOpenChange={closeDialog}
      />
    </li>
  );
}
