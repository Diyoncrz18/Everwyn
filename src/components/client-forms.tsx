"use client";

import type { ReactElement } from "react";

import { deleteClient, saveClient } from "@/app/(app)/actions";
import { FormDialog } from "@/components/form-dialog";
import { AddButton, InputField } from "@/components/forms";
import { Button } from "@/components/ui/button";
import type { Client } from "@/lib/clients";

type Controlled = { open: boolean; onOpenChange: (open: boolean) => void };

/** A button that opens the dialog, or a dialog opened from a menu. */
type Opened =
  | { trigger: ReactElement; open?: undefined; onOpenChange?: undefined }
  | ({ trigger?: undefined } & Controlled);

const clientDialog = {
  action: saveClient,
  disablePointerDismissal: true,
  className: "max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg",
};

export function AddClient() {
  return (
    <FormDialog
      title="Tambah klien"
      trigger={<AddButton variant="default">Tambah klien</AddButton>}
      {...clientDialog}
    >
      <ClientFields />
    </FormDialog>
  );
}

export function EditClient({ client, ...dialog }: { client: Client } & Opened) {
  return (
    <FormDialog title="Ubah klien" {...clientDialog} {...dialog}>
      <input type="hidden" name="id" value={client.id} />
      <ClientFields client={client} />
    </FormDialog>
  );
}

export function DeleteClient({
  client,
  ...dialog
}: { client: Client } & Controlled) {
  return (
    <FormDialog
      title="Hapus klien?"
      action={deleteClient}
      submit={
        <Button type="submit" variant="destructive">
          Hapus
        </Button>
      }
      {...dialog}
    >
      <input type="hidden" name="id" value={client.id} />
      <p className="min-w-0 wrap-anywhere text-muted-foreground">
        {client.name} akan dihapus permanen. Proyeknya tetap ada, tetapi menjadi
        tanpa klien.
      </p>
    </FormDialog>
  );
}

function ClientFields({ client }: { client?: Client }) {
  return (
    <>
      <InputField
        label="Nama"
        name="name"
        maxLength={80}
        placeholder="Budi Santoso"
        defaultValue={client?.name}
        required
      />
      <InputField
        label="Perusahaan (opsional)"
        name="company"
        maxLength={80}
        defaultValue={client?.company ?? ""}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          label="Email (opsional)"
          name="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          defaultValue={client?.email ?? ""}
        />
        <InputField
          label="Nomor telepon (opsional)"
          name="phone"
          type="tel"
          maxLength={30}
          placeholder="0812-3456-7890"
          defaultValue={client?.phone ?? ""}
        />
      </div>
      <InputField
        label="Catatan (opsional)"
        name="notes"
        maxLength={500}
        defaultValue={client?.notes ?? ""}
      />
    </>
  );
}
