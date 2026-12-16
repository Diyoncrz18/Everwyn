"use client";

import {
  FileText,
  Inbox,
  Lightbulb,
  Link2,
  Pencil,
  Pin,
  PinOff,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { pinBox } from "@/app/(app)/actions";
import { CARD } from "@/components/dashboard-card";
import {
  CardMenu,
  NoteGrid,
  PinnedIcon,
  useSave,
} from "@/components/note-card";
import {
  AddBox,
  AddNote,
  COLORS,
  DeleteBox,
  EditBox,
  ICONS,
} from "@/components/note-forms";
import { SearchInput } from "@/components/search-input";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { linkOf, matches, NO_BOX, type Note, type NoteBox } from "@/lib/notes";
import { cn } from "@/lib/utils";

export function NoteBoxes({
  boxes,
  notes,
}: {
  boxes: NoteBox[];
  notes: Note[];
}) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const foundBoxes = boxes.filter(({ name }) =>
    name.toLowerCase().includes(search),
  );
  const foundNotes = search
    ? notes.filter((note) => !note.archived && matches(note, search))
    : [];
  const loose = notes.filter(({ box_id }) => !box_id);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-xl font-medium">Catatan</h1>
        <AddNote boxes={boxes} />
        <AddBox />
      </div>
      {boxes.length + notes.length === 0 ? (
        <div className="m-auto grid max-w-sm justify-items-center gap-4 py-24 text-center">
          <span
            aria-hidden
            className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground"
          >
            <Lightbulb className="size-6" />
          </span>
          <div>
            <p className="text-lg font-medium">Buat kotak ide pertama Anda</p>
            <p className="text-muted-foreground">
              Kelompokkan ide per topik, misalnya Ide bisnis atau Bacaan, lalu
              isi dengan teks dan tautan.
            </p>
          </div>
        </div>
      ) : (
        <>
          <SearchInput
            label="Cari kotak atau catatan"
            value={query}
            onChange={setQuery}
          />
          <ul className="grid gap-4 empty:hidden sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {foundBoxes.map((box) => (
              <BoxItem
                key={box.id}
                box={box}
                notes={notes.filter(({ box_id }) => box_id === box.id)}
              />
            ))}
            {loose.length > 0 && !search && (
              <BoxCard
                href={`/catatan/${NO_BOX}`}
                name="Tanpa kotak"
                icon={Inbox}
                color="gray"
                notes={loose}
              />
            )}
          </ul>
          {foundNotes.length > 0 && (
            <section className="grid gap-4">
              <h2 className="font-medium">
                Catatan yang cocok ({foundNotes.length})
              </h2>
              <NoteGrid notes={foundNotes} boxes={boxes} showBox />
            </section>
          )}
          {search && foundBoxes.length + foundNotes.length === 0 && (
            <p className="py-12 text-center text-muted-foreground">
              Tidak ada yang cocok.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function BoxItem({ box, notes }: { box: NoteBox; notes: Note[] }) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const { save, error } = useSave();
  const closeDialog = () => setDialog(null);

  return (
    <BoxCard
      href={`/catatan/${box.id}`}
      name={box.name}
      icon={(ICONS[box.icon] ?? ICONS.lightbulb).icon}
      color={box.color}
      notes={notes}
    >
      {box.pinned && <PinnedIcon className="absolute top-3 left-3" />}
      <CardMenu
        label={`Menu kotak ${box.name}`}
        className="absolute top-2 right-2 m-0"
      >
        <DropdownMenuItem
          onClick={() => save(() => pinBox(box.id, !box.pinned))}
        >
          {box.pinned ? <PinOff /> : <Pin />}
          {box.pinned ? "Lepas sematan" : "Sematkan"}
        </DropdownMenuItem>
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
      <p role="alert" className="px-4 pb-4 text-destructive empty:hidden">
        {error}
      </p>
      <EditBox box={box} open={dialog === "edit"} onOpenChange={closeDialog} />
      <DeleteBox
        box={box}
        open={dialog === "delete"}
        onOpenChange={closeDialog}
      />
    </BoxCard>
  );
}

function BoxCard({
  href,
  name,
  icon: Icon,
  color,
  notes,
  children,
}: {
  href: string;
  name: string;
  icon: LucideIcon;
  color: string;
  notes: Note[];
  children?: ReactNode;
}) {
  const active = notes.filter(({ archived }) => !archived);
  const links = active.filter(({ content }) => linkOf(content)).length;
  const { tint, text } = COLORS[color] ?? COLORS.gray;

  return (
    <li>
      <Card
        className={cn(
          CARD,
          "relative h-full items-center gap-0 py-0 text-center transition-colors hover:border-foreground/40 has-[a:focus-visible]:border-ring has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50",
        )}
      >
        <div aria-hidden className={cn("h-24 w-full", tint)} />
        <span
          aria-hidden
          className="-mt-8 overflow-hidden rounded-xl border bg-background"
        >
          <span className={cn("grid size-16 place-items-center", tint, text)}>
            <Icon className="size-7" />
          </span>
        </span>
        <h2 className="max-w-full px-4 pt-3 text-lg font-medium break-words">
          <Link
            href={href}
            className="outline-none after:absolute after:inset-0"
          >
            {name}
          </Link>
        </h2>
        <p className="flex gap-4 pt-1 pb-5 text-muted-foreground">
          <Count icon={FileText} label="teks" value={active.length - links} />
          <Count icon={Link2} label="tautan" value={links} />
        </p>
        {children}
      </Card>
    </li>
  );
}

const Count = ({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
}) => (
  <span className="flex items-center gap-1.5">
    <Icon aria-hidden className="size-4" />
    {value} {label}
  </span>
);
