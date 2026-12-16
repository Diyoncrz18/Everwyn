"use client";

import { useState, useTransition } from "react";

import { deleteAi, saveAi, testAi } from "@/app/(app)/actions";
import { FormDialog } from "@/components/form-dialog";
import { InputField } from "@/components/forms";
import { SettingsForm } from "@/components/profile-forms";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AiSettings({
  example,
  saved,
}: {
  example: string;
  saved?: { baseUrl: string; model: string; hasKey: boolean };
}) {
  const [saves, setSaves] = useState(0);

  async function save(form: FormData) {
    const error = await saveAi(form);
    if (!error) setSaves((saves) => saves + 1);
    return error;
  }

  return (
    <div className="grid gap-6">
      <p className="text-muted-foreground">
        Jalankan 9router, buka dashboard-nya, lalu salin alamat dan kuncinya
        dari menu Endpoint.
      </p>
      <SettingsForm action={save} submit="Simpan" done="Pengaturan tersimpan.">
        <div className="grid basis-full gap-4">
          <InputField
            label="Alamat API"
            name="base_url"
            inputMode="url"
            autoComplete="off"
            defaultValue={saved?.baseUrl}
            placeholder={example}
            required
          />
          <div className="grid gap-2">
            <InputField
              label="Kunci API"
              name="api_key"
              type="password"
              // With "off", browsers may fill in the password of Everwyn.
              autoComplete="new-password"
              aria-describedby="ai-key-hint"
              placeholder={
                saved?.hasKey ? "Tersimpan. Isi untuk mengganti" : undefined
              }
            />
            <p id="ai-key-hint" className="text-muted-foreground">
              {saved?.hasKey
                ? "Kosongkan untuk tetap memakai kunci yang tersimpan. Kunci dihapus kalau servernya diganti."
                : "Boleh kosong kalau 9router tidak memintanya."}
            </p>
          </div>
          <InputField
            label="Model"
            name="model"
            list="ai-models"
            autoComplete="off"
            maxLength={200}
            defaultValue={saved?.model}
            placeholder="Pilih atau ketik nama model"
            required
          />
        </div>
      </SettingsForm>
      {saved && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-6">
          <TestButton key={saves} />
          <FormDialog
            title="Hapus koneksi AI?"
            action={deleteAi}
            trigger={<Button variant="ghost">Hapus koneksi</Button>}
            submit={
              <Button type="submit" variant="destructive">
                Hapus
              </Button>
            }
          >
            <p className="text-muted-foreground">
              Alamat, model, dan kunci API akan dihapus dari Everwyn.
            </p>
          </FormDialog>
        </div>
      )}
    </div>
  );
}

/** Tests what is saved, not what is typed in the form. */
function TestButton() {
  const [result, setResult] = useState<{ ok: boolean; text: string }>();
  const [pending, startTransition] = useTransition();

  function test() {
    setResult(undefined);
    startTransition(async () =>
      setResult(
        await testAi().catch(() => ({
          ok: false,
          text: "Gagal menguji. Coba lagi.",
        })),
      ),
    );
  }

  return (
    <>
      <Button variant="outline" disabled={pending} onClick={test}>
        {pending ? "Menguji..." : "Tes koneksi"}
      </Button>
      <p
        role="status"
        className={cn(
          "order-last basis-full break-words empty:hidden",
          !result?.ok && "text-destructive",
        )}
      >
        {result?.text}
      </p>
    </>
  );
}
