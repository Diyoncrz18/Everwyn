"use client";

import {
  useState,
  useTransition,
  type ReactNode,
  type SubmitEvent,
} from "react";
import { requestFormReset } from "react-dom";

import {
  changePassword,
  saveProfile,
  type SaveResult,
} from "@/app/(app)/actions";
import { InputField } from "@/components/forms";
import { Button } from "@/components/ui/button";

export function NameForm({ name }: { name: string }) {
  return (
    <SettingsForm action={saveProfile} submit="Simpan" done="Nama tersimpan.">
      <div className="min-w-48 flex-1">
        <InputField
          label="Nama"
          name="display_name"
          autoComplete="name"
          defaultValue={name}
          required
        />
      </div>
    </SettingsForm>
  );
}

export function PasswordForm() {
  return (
    <SettingsForm
      action={changePassword}
      submit="Ganti password"
      done="Password berhasil diganti."
    >
      <div className="grid basis-full gap-4">
        <InputField
          label="Password lama"
          name="current"
          type="password"
          autoComplete="current-password"
          required
        />
        <InputField
          label="Password baru"
          name="next"
          type="password"
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          minLength={8}
          required
        />
        <InputField
          label="Ulangi password baru"
          name="repeat"
          type="password"
          autoComplete="new-password"
          required
        />
      </div>
    </SettingsForm>
  );
}

export function SettingsForm({
  action,
  submit,
  done,
  children,
}: {
  action: (form: FormData) => Promise<SaveResult>;
  submit: string;
  done: string;
  children: ReactNode;
}) {
  // Undefined until the form was sent, null once it was saved.
  const [result, setResult] = useState<SaveResult>();
  const [pending, startTransition] = useTransition();

  // Not <form action>: React would clear the fields even when saving fails.
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setResult(undefined);
    startTransition(async () => {
      const error = await action(new FormData(form));
      setResult(error);
      // Waits for the saved values, so the old ones do not flash.
      if (!error) startTransition(() => requestFormReset(form));
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-x-2 gap-y-4"
    >
      {children}
      <Button type="submit" disabled={pending} className="ml-auto">
        {submit}
      </Button>
      <p
        role="alert"
        className="basis-full text-sm text-destructive empty:hidden"
      >
        {result}
      </p>
      <p
        role="status"
        className="basis-full text-sm text-muted-foreground empty:hidden"
      >
        {result === null && done}
      </p>
    </form>
  );
}
