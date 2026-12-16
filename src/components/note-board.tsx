"use client";

import { Archive, ChevronLeft, Inbox } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { NoteGrid } from "@/components/note-card";
import { AddNote, COLORS, ICONS } from "@/components/note-forms";
import { SearchInput } from "@/components/search-input";
import { Button, buttonVariants } from "@/components/ui/button";
import { matches, type Note, type NoteBox } from "@/lib/notes";
import { cn } from "@/lib/utils";

/** The notes in one box, or the ones in no box. */
export function NoteBoard({
  box,
  boxes,
  notes,
}: {
  box?: NoteBox;
  boxes: NoteBox[];
  notes: Note[];
}) {
  const [query, setQuery] = useState("");
  const [archive, setArchive] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);

  const shown = notes.filter(({ archived }) => archived === archive);
  const counts = new Map<string, number>();
  for (const tag of shown.flatMap(({ tags }) => tags))
    counts.set(tag, (counts.get(tag) ?? 0) + 1);
  // A picked tag may be gone after a note was changed.
  const filter = picked.filter((tag) => counts.has(tag));
  const search = query.trim().toLowerCase();
  const found = shown.filter(
    (note) =>
      matches(note, search) && filter.every((tag) => note.tags.includes(tag)),
  );

  const { tint, text } = COLORS[box?.color ?? "gray"] ?? COLORS.gray;
  const Icon = box ? (ICONS[box.icon] ?? ICONS.lightbulb).icon : Inbox;

  return (
    <div className="grid gap-4">
      <Link
        href="/catatan"
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "-ml-2 justify-self-start",
        )}
      >
        <ChevronLeft />
        Semua kotak
      </Link>
      <header
        className={cn(
          "flex min-h-36 items-end gap-4 rounded-xl border p-4 sm:p-6",
          tint,
        )}
      >
        <span
          aria-hidden
          className={cn(
            "grid size-14 shrink-0 place-items-center rounded-xl border bg-background",
            text,
          )}
        >
          <Icon className="size-7" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold break-words">
            {box?.name ?? "Tanpa kotak"}
          </h1>
          <p className="text-foreground/70">
            {shown.length} catatan{archive && " di arsip"}
          </p>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-60 flex-1">
          <SearchInput label="Cari catatan" value={query} onChange={setQuery} />
        </div>
        <Button
          variant={archive ? "default" : "outline"}
          aria-pressed={archive}
          onClick={() => setArchive(!archive)}
        >
          <Archive />
          Arsip
        </Button>
        <AddNote boxes={boxes} boxId={box?.id} variant="default" />
      </div>
      {counts.size > 0 && (
        <div
          role="group"
          aria-label="Saring menurut tag"
          className="flex flex-wrap gap-2"
        >
          {[...counts].map(([tag, count]) => {
            const active = filter.includes(tag);
            return (
              <Button
                key={tag}
                size="sm"
                variant={active ? "default" : "outline"}
                aria-pressed={active}
                className="max-w-full"
                onClick={() =>
                  setPicked(
                    active
                      ? filter.filter((other) => other !== tag)
                      : [...filter, tag],
                  )
                }
              >
                <span className="truncate">{tag}</span>
                <span className="opacity-70">{count}</span>
              </Button>
            );
          })}
        </div>
      )}
      {found.length > 0 ? (
        <NoteGrid notes={found} boxes={boxes} />
      ) : (
        <p className="py-16 text-center text-muted-foreground">
          {search || filter.length > 0
            ? "Tidak ada yang cocok."
            : archive
              ? "Arsip masih kosong."
              : "Belum ada catatan di sini."}
        </p>
      )}
    </div>
  );
}
