"use client";

import {
  useState,
  useTransition,
  type ReactElement,
  type ReactNode,
  type SubmitEvent,
} from "react";

import type { SaveResult } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function FormDialog({
  title,
  action,
  trigger,
  submit = <Button type="submit">Simpan</Button>,
  className,
  disablePointerDismissal,
  children,
  ...controlled
}: {
  title: string;
  action: (form: FormData) => Promise<SaveResult>;
  submit?: ReactElement;
  className?: string;
  disablePointerDismissal?: boolean;
  children: ReactNode;
} & (
  | { trigger: ReactElement; open?: undefined; onOpenChange?: undefined }
  | {
      trigger?: undefined;
      open: boolean;
      onOpenChange: (open: boolean) => void;
    }
)) {
  const [ownOpen, setOwnOpen] = useState(false);
  const { open = ownOpen, onOpenChange: setOpen = setOwnOpen } = controlled;
  const [error, setError] = useState<SaveResult>(null);
  const [pending, startTransition] = useTransition();

  // Not <form action>: React would clear the fields even when saving fails.
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await action(form);
      setError(result);
      if (!result) setOpen(false);
    });
  }

  return (
    <Dialog
      open={open}
      disablePointerDismissal={disablePointerDismissal}
      onOpenChange={(next) => {
        setOpen(next);
        setError(null);
      }}
    >
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className={className}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          {children}
          <p role="alert" className="text-sm text-destructive empty:hidden">
            {error}
          </p>
          <fieldset disabled={pending} className="grid">
            {submit}
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
