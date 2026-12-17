"use client";

import {
  Archive,
  ArchiveRestore,
  EllipsisVertical,
  FileText,
  Link2,
  Pencil,
  Pin,
  PinOff,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { Suspense, use, useState, useTransition, type ReactNode } from "react";

import { markNote, type SaveResult } from "@/app/(app)/actions";
import { CARD } from "@/components/dashboard-card";
import { COLORS, DeleteNote, EditNote } from "@/components/note-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { LinkPreview } from "@/lib/link-preview";
import { linkOf, type Note, type NoteBox } from "@/lib/notes";
import { cn } from "@/lib/utils";

/** Cards of different heights, packed in columns. */
export function NoteGrid({
  notes,
  boxes,
  showBox = false,
}: {
  notes: Note[];
  boxes: NoteBox[];
  showBox?: boolean;
}) {
  return (
    <ul className="-mb-4 columns-1 gap-4 md:columns-2 xl:columns-3">
      {notes.map((note) => (
        <li key={note.id} className="mb-4 break-inside-avoid">
          <NoteCard note={note} boxes={boxes} showBox={showBox} />
        </li>
      ))}
    </ul>
  );
}

function NoteCard({
  note,
  boxes,
  showBox,
}: {
  note: Note;
  boxes: NoteBox[];
  showBox: boolean;
}) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const { save, error } = useSave();
  const { id, title, content, color, tags, pinned, archived } = note;
  const link = linkOf(content);
  const box = showBox && boxes.find((row) => row.id === note.box_id);
  const closeDialog = () => setDialog(null);

  return (
    <Card className={cn(CARD, "gap-3 p-4", COLORS[color]?.tint)}>
      <div className="flex items-center gap-2 text-foreground/70">
        {link ? (
          <Link2 aria-hidden className="size-4" />
        ) : (
          <FileText aria-hidden className="size-4" />
        )}
        {link ? "Tautan" : "Teks"}
        {pinned && <PinnedIcon />}
        <CardMenu label={`Menu catatan ${title || content.slice(0, 40)}`}>
          {!archived && (
            <DropdownMenuItem
              onClick={() => save(() => markNote(id, { pinned: !pinned }))}
            >
              {pinned ? <PinOff /> : <Pin />}
              {pinned ? "Lepas sematan" : "Sematkan"}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={() => save(() => markNote(id, { archived: !archived }))}
          >
            {archived ? <ArchiveRestore /> : <Archive />}
            {archived ? "Keluarkan dari arsip" : "Arsipkan"}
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
      </div>
      {title && <h3 className="font-medium break-words">{title}</h3>}
      {link && note.preview ? (
        <Suspense fallback={<Skeleton className="h-56 rounded-lg" />}>
          <LinkCard link={link} preview={note.preview} short={!!title} />
        </Suspense>
      ) : link ? (
        <BareLink link={link} short={!!title} />
      ) : (
        content && <NoteText>{content}</NoteText>
      )}
      {tags.length > 0 && (
        <ul aria-label="Tag" className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <li key={tag} className="max-w-full">
              <Badge variant="outline" className="max-w-full">
                <span className="truncate">{tag}</span>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <p className="flex flex-wrap justify-between gap-x-4 text-xs text-foreground/70">
        {note.updated}
        {box && (
          <Link
            href={`/catatan/${box.id}`}
            className="max-w-full truncate underline-offset-4 hover:underline"
          >
            {box.name}
          </Link>
        )}
      </p>
      <p role="alert" className="text-destructive empty:hidden">
        {error}
      </p>
      <EditNote
        note={note}
        boxes={boxes}
        open={dialog === "edit"}
        onOpenChange={closeDialog}
      />
      <DeleteNote
        note={note}
        open={dialog === "delete"}
        onOpenChange={closeDialog}
      />
    </Card>
  );
}

function LinkCard({
  link,
  preview,
  short,
}: {
  link: URL;
  preview: Promise<LinkPreview>;
  short: boolean;
}) {
  const { title, description, image, site } = use(preview);
  const [broken, setBroken] = useState(false);
  if (!title && !image) return <BareLink link={link} short={short} />;

  return (
    <a
      href={link.href}
      target="_blank"
      rel="noreferrer"
      className="overflow-hidden rounded-lg border bg-background outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {image && !broken && (
        // eslint-disable-next-line @next/next/no-img-element -- pictures come from any site, which next/image would need listed one by one
        <img
          src={image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="aspect-[1.91/1] w-full border-b object-cover"
        />
      )}
      <span className="grid gap-1 p-3">
        <span className="truncate text-xs text-muted-foreground">
          {site ?? link.hostname.replace(/^www\./, "")}
        </span>
        {title && (
          <span className="line-clamp-2 font-medium break-words">{title}</span>
        )}
        {description && (
          <span className="line-clamp-3 text-sm break-words text-muted-foreground">
            {description}
          </span>
        )}
      </span>
    </a>
  );
}

/** Only the address, when the note has its own title or the page told nothing. */
const BareLink = ({ link, short }: { link: URL; short: boolean }) => (
  <a
    href={link.href}
    target="_blank"
    rel="noreferrer"
    className="rounded-sm break-all underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    {short ? link.hostname : link.href}
  </a>
);

const isLong = (text: string) =>
  text.length > 300 || text.split("\n").length > 8;

function NoteText({ children }: { children: string }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div>
      <p
        className={cn(
          "break-words whitespace-pre-wrap",
          isLong(children) && !expanded && "line-clamp-8",
        )}
      >
        {children}
      </p>
      {isLong(children) && (
        <Button
          variant="link"
          aria-expanded={expanded}
          className="h-auto px-0 pt-2"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Ringkas" : "Selengkapnya"}
        </Button>
      )}
    </div>
  );
}

export const PinnedIcon = ({ className }: { className?: string }) => (
  <Pin
    role="img"
    aria-label="Disematkan"
    className={cn("size-4 rotate-45 fill-current text-rose-600", className)}
  />
);

export function CardMenu({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            className={cn("-my-1 -mr-2 ml-auto", className)}
          />
        }
      >
        <EllipsisVertical />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Runs a server action and keeps its error message. */
export function useSave() {
  const [error, setError] = useState<SaveResult>(null);
  const [, startTransition] = useTransition();

  const save = (action: () => Promise<SaveResult>) =>
    startTransition(async () =>
      setError(await action().catch(() => "Gagal disimpan. Coba lagi.")),
    );
  return { save, error };
}
