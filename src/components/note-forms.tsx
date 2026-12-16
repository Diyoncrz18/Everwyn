"use client";

import {
  BookOpen,
  Briefcase,
  Code,
  Heart,
  Lightbulb,
  Music,
  Plane,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { deleteBox, deleteNote, saveBox, saveNote } from "@/app/(app)/actions";
import { FormDialog } from "@/components/form-dialog";
import { AddButton, Field, InputField } from "@/components/forms";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import type { Note, NoteBox } from "@/lib/notes";
import { cn } from "@/lib/utils";

// The database only accepts these names.
export const COLORS: Record<
  string,
  { label: string; dot: string; tint: string; text: string }
> = {
  gray: {
    label: "Abu-abu",
    dot: "bg-neutral-500",
    tint: "bg-muted",
    text: "text-muted-foreground",
  },
  amber: {
    label: "Kuning",
    dot: "bg-amber-600",
    tint: "bg-amber-500/15",
    text: "text-amber-700 dark:text-amber-400",
  },
  rose: {
    label: "Merah",
    dot: "bg-rose-600",
    tint: "bg-rose-500/15",
    text: "text-rose-700 dark:text-rose-400",
  },
  teal: {
    label: "Hijau",
    dot: "bg-teal-600",
    tint: "bg-teal-500/15",
    text: "text-teal-700 dark:text-teal-400",
  },
  blue: {
    label: "Biru",
    dot: "bg-blue-600",
    tint: "bg-blue-500/15",
    text: "text-blue-700 dark:text-blue-400",
  },
};

export const ICONS: Record<string, { label: string; icon: LucideIcon }> = {
  lightbulb: { label: "Lampu", icon: Lightbulb },
  briefcase: { label: "Tas kerja", icon: Briefcase },
  code: { label: "Kode", icon: Code },
  book: { label: "Buku", icon: BookOpen },
  bag: { label: "Belanja", icon: ShoppingBag },
  plane: { label: "Pesawat", icon: Plane },
  music: { label: "Musik", icon: Music },
  heart: { label: "Hati", icon: Heart },
};

type Controlled = { open: boolean; onOpenChange: (open: boolean) => void };

export function AddBox() {
  return (
    <FormDialog
      title="Tambah kotak"
      action={saveBox}
      trigger={<AddButton variant="default">Tambah kotak</AddButton>}
    >
      <BoxFields />
    </FormDialog>
  );
}

export function EditBox({ box, ...dialog }: { box: NoteBox } & Controlled) {
  return (
    <FormDialog title="Ubah kotak" action={saveBox} {...dialog}>
      <input type="hidden" name="id" value={box.id} />
      <BoxFields {...box} />
    </FormDialog>
  );
}

function BoxFields({
  name,
  icon = "lightbulb",
  color = "teal",
}: Partial<NoteBox>) {
  return (
    <>
      <InputField
        label="Nama"
        name="name"
        maxLength={60}
        defaultValue={name}
        required
      />
      <Choices legend="Ikon">
        {Object.entries(ICONS).map(([value, { label, icon: Icon }]) => (
          <Choice
            key={value}
            name="icon"
            value={value}
            label={label}
            defaultChecked={value === icon}
            className="rounded-lg border text-muted-foreground peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground"
          >
            <Icon className="size-4" />
          </Choice>
        ))}
      </Choices>
      <ColorChoices color={color} />
    </>
  );
}

export function DeleteBox({ box, ...dialog }: { box: NoteBox } & Controlled) {
  return (
    <FormDialog
      title="Hapus kotak?"
      action={deleteBox}
      submit={<DeleteButton />}
      {...dialog}
    >
      <input type="hidden" name="id" value={box.id} />
      <p className="min-w-0 break-words text-muted-foreground">
        Kotak {box.name} akan dihapus. Catatan di dalamnya tetap ada dan pindah
        ke Tanpa kotak.
      </p>
    </FormDialog>
  );
}

// A click outside must not throw away a long text.
const noteDialog = {
  action: saveNote,
  disablePointerDismissal: true,
  className: "max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg",
};

export function AddNote({
  boxes,
  boxId,
  variant,
}: {
  boxes: NoteBox[];
  boxId?: string;
  variant?: ComponentProps<typeof Button>["variant"];
}) {
  return (
    <FormDialog
      title="Tambah catatan"
      trigger={<AddButton variant={variant}>Tambah catatan</AddButton>}
      {...noteDialog}
    >
      <NoteFields boxes={boxes} box_id={boxId} />
    </FormDialog>
  );
}

export function EditNote({
  note,
  boxes,
  ...dialog
}: { note: Note; boxes: NoteBox[] } & Controlled) {
  return (
    <FormDialog title="Ubah catatan" {...noteDialog} {...dialog}>
      <input type="hidden" name="id" value={note.id} />
      <NoteFields boxes={boxes} {...note} />
    </FormDialog>
  );
}

function NoteFields({
  boxes,
  box_id,
  title,
  content,
  color = "gray",
  tags = [],
}: Partial<Note> & { boxes: NoteBox[] }) {
  return (
    <>
      <Field label="Isi">
        <textarea
          name="content"
          rows={6}
          autoFocus
          defaultValue={content}
          placeholder="Tulis ide, atau tempel satu tautan saja"
          className="field-sizing-content max-h-[40svh] min-h-32 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base font-normal outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
        />
      </Field>
      <InputField
        label="Judul (opsional)"
        name="title"
        maxLength={120}
        defaultValue={title}
      />
      <InputField
        label="Tag (opsional)"
        name="tags"
        maxLength={200}
        defaultValue={tags.join(", ")}
        placeholder="Pisahkan dengan koma"
      />
      <Field label="Kotak">
        <NativeSelect
          name="box_id"
          defaultValue={box_id ?? ""}
          className="w-full"
        >
          <NativeSelectOption value="">Tanpa kotak</NativeSelectOption>
          {boxes.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <ColorChoices color={color} />
    </>
  );
}

export function DeleteNote({ note, ...dialog }: { note: Note } & Controlled) {
  return (
    <FormDialog
      title="Hapus catatan?"
      action={deleteNote}
      submit={<DeleteButton />}
      {...dialog}
    >
      <input type="hidden" name="id" value={note.id} />
      <p className="line-clamp-3 min-w-0 break-words text-muted-foreground">
        Catatan ini akan dihapus permanen: {note.title || note.content}
      </p>
    </FormDialog>
  );
}

const DeleteButton = () => (
  <Button type="submit" variant="destructive">
    Hapus
  </Button>
);

const ColorChoices = ({ color }: { color: string }) => (
  <Choices legend="Warna">
    {Object.entries(COLORS).map(([value, { label, dot }]) => (
      <Choice
        key={value}
        name="color"
        value={value}
        label={label}
        defaultChecked={value === color}
        className={cn(
          "rounded-full ring-offset-2 ring-offset-popover peer-checked:ring-2 peer-checked:ring-foreground",
          dot,
        )}
      />
    ))}
  </Choices>
);

function Choices({
  legend,
  children,
}: {
  legend: string;
  children: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm leading-none font-medium">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Choice({
  label,
  className,
  children,
  ...props
}: { label: string } & ComponentProps<"input">) {
  return (
    <label title={label} className="relative cursor-pointer">
      <input
        type="radio"
        aria-label={label}
        className="peer sr-only"
        {...props}
      />
      <span
        className={cn(
          "grid size-8 place-items-center peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring",
          className,
        )}
      >
        {children}
      </span>
    </label>
  );
}
