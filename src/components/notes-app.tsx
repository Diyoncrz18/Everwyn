"use client";

import {
  Check,
  ChevronLeft,
  NotebookPen,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { deleteNote, saveNote } from "@/app/(app)/actions";
import { CARD } from "@/components/dashboard-card";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Tables } from "@/lib/database.types";
import { cn } from "@/lib/utils";

type Note = Pick<Tables<"notes">, "id" | "title" | "content" | "color"> & {
  /** When it last changed, ready to show. */
  updated: string;
  state?: "saving" | "saved" | "failed";
};

const SAVE_DELAY = 600;

// The database only accepts these names.
const COLORS: Record<string, { label: string; dot: string; card: string }> = {
  gray: { label: "Abu-abu", dot: "bg-neutral-500", card: "bg-muted/60" },
  amber: {
    label: "Kuning",
    dot: "bg-amber-600",
    card: "border-amber-600/25 bg-amber-500/10",
  },
  rose: {
    label: "Merah",
    dot: "bg-rose-600",
    card: "border-rose-600/25 bg-rose-500/10",
  },
  teal: {
    label: "Hijau",
    dot: "bg-teal-600",
    card: "border-teal-600/25 bg-teal-500/10",
  },
  blue: {
    label: "Biru",
    dot: "bg-blue-600",
    card: "border-blue-600/25 bg-blue-500/10",
  },
};

const isBlank = ({ title, content }: Note) => !title.trim() && !content.trim();
const nameOf = ({ title, content }: Note) =>
  title.trim() || content.trim().split("\n")[0] || "Catatan baru";

export function NotesApp({ saved }: { saved: Note[] }) {
  const [notes, setNotes] = useState(saved);
  const [selectedId, setSelectedId] = useState(saved[0]?.id);
  const [query, setQuery] = useState("");
  // Small screens show either the list or the editor.
  const [editing, setEditing] = useState(false);
  const timers = useRef(new Map<string, number>());

  const selected = notes.find(({ id }) => id === selectedId);
  const search = query.trim().toLowerCase();
  const found = notes.filter(({ title, content }) =>
    `${title}\n${content}`.toLowerCase().includes(search),
  );
  const unsaved = notes.some(
    ({ state }) => state === "saving" || state === "failed",
  );

  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  function open(id: string) {
    setSelectedId(id);
    setEditing(true);
  }

  function add() {
    setQuery("");
    const blank = notes.find(isBlank);
    if (blank) return open(blank.id);
    const note: Note = {
      id: crypto.randomUUID(),
      title: "",
      content: "",
      color: "gray",
      updated: "Baru saja",
    };
    setNotes([note, ...notes]);
    open(note.id);
  }

  /** Shows the change at once and saves it after a short pause in typing. */
  function change(note: Note) {
    setNotes((rows) =>
      rows.map((row) =>
        row.id === note.id
          ? { ...note, updated: "Baru saja", state: "saving" }
          : row,
      ),
    );
    window.clearTimeout(timers.current.get(note.id));
    timers.current.set(
      note.id,
      window.setTimeout(() => save(note), SAVE_DELAY),
    );
  }

  async function save(note: Note) {
    const timer = timers.current.get(note.id);
    const failed = await saveNote(note).catch(() => true);
    // A newer change reports its own result.
    if (timers.current.get(note.id) !== timer) return;
    setNotes((rows) =>
      rows.map((row) =>
        row.id === note.id
          ? { ...row, state: failed ? "failed" : "saved" }
          : row,
      ),
    );
  }

  async function remove(note: Note, form: FormData) {
    // A save that still waits would bring the note back.
    window.clearTimeout(timers.current.get(note.id));
    const error = await deleteNote(form);
    if (error) {
      if (note.state) change(note);
      return error;
    }
    const rest = notes.filter(({ id }) => id !== note.id);
    setNotes(rest);
    setSelectedId(rest[0]?.id);
    setEditing(false);
    return null;
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-medium">Catatan</h1>
        <Button onClick={add}>
          <Plus />
          Tambah catatan
        </Button>
      </div>
      <Card
        className={cn(
          CARD,
          "h-[calc(100svh-10rem)] min-h-[34rem] flex-row gap-0 py-0",
        )}
      >
        <section
          aria-labelledby="notes-heading"
          className={cn(
            "w-full shrink-0 flex-col lg:flex lg:w-80 lg:border-r",
            editing ? "hidden" : "flex",
          )}
        >
          <div className="relative p-4 pb-0">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-6 left-7 size-4 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label="Cari catatan"
              placeholder="Cari catatan..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="pl-9"
            />
          </div>
          <h2
            id="notes-heading"
            className="flex items-center justify-between p-4 font-medium"
          >
            Semua catatan
            <span className="text-muted-foreground">{found.length}</span>
          </h2>
          {found.length > 0 ? (
            <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4">
              {found.map((note) => (
                <li key={note.id}>
                  <button
                    type="button"
                    aria-current={note.id === selectedId ? "true" : undefined}
                    onClick={() => open(note.id)}
                    className={cn(
                      "block w-full rounded-lg border p-4 text-left transition-colors outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50",
                      COLORS[note.color]?.card,
                      note.id === selectedId && "lg:border-foreground/60",
                    )}
                  >
                    <span className="block truncate font-medium">
                      {nameOf(note)}
                    </span>
                    {note.title.trim() && note.content.trim() && (
                      <span className="line-clamp-2 break-words text-foreground/70">
                        {note.content}
                      </span>
                    )}
                    <span className="mt-2 block text-xs text-foreground/70">
                      {note.updated}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 text-muted-foreground">
              {search ? "Tidak ada yang cocok." : "Belum ada catatan."}
            </p>
          )}
        </section>

        <section
          aria-label="Isi catatan"
          className={cn(
            "min-w-0 flex-1 flex-col lg:flex",
            editing ? "flex" : "hidden",
          )}
        >
          {selected ? (
            <>
              <div className="flex items-center gap-4 border-b px-4 py-3 sm:px-6">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Kembali ke daftar catatan"
                  className="-ml-2 lg:hidden"
                  onClick={() => setEditing(false)}
                >
                  <ChevronLeft />
                </Button>
                <ColorPicker
                  value={selected.color}
                  onChange={(color) => change({ ...selected, color })}
                />
                <FormDialog
                  title="Hapus catatan?"
                  action={(form) => remove(selected, form)}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="ml-auto"
                      aria-label={`Hapus catatan ${nameOf(selected)}`}
                    >
                      <Trash2 />
                    </Button>
                  }
                  submit={
                    <Button type="submit" variant="destructive">
                      Hapus
                    </Button>
                  }
                >
                  <input type="hidden" name="id" value={selected.id} />
                  <p className="min-w-0 break-words text-muted-foreground">
                    {nameOf(selected)} akan dihapus permanen.
                  </p>
                </FormDialog>
              </div>
              <div
                key={selected.id}
                className="flex min-h-0 flex-1 flex-col gap-4 p-4 sm:p-6"
              >
                {/* A textarea, so that a long title wraps instead of being cut. */}
                <textarea
                  aria-label="Judul catatan"
                  placeholder="Judul"
                  rows={1}
                  maxLength={120}
                  autoFocus={isBlank(selected)}
                  value={selected.title}
                  onChange={(event) =>
                    change({
                      ...selected,
                      title: event.target.value.replaceAll("\n", " "),
                    })
                  }
                  className="field-sizing-content w-full shrink-0 resize-none bg-transparent text-2xl font-semibold outline-none placeholder:text-muted-foreground"
                />
                <textarea
                  aria-label="Isi catatan"
                  placeholder="Tulis ide, rencana, atau apa pun yang terpikirkan..."
                  value={selected.content}
                  onChange={(event) =>
                    change({ ...selected, content: event.target.value })
                  }
                  className="min-h-0 w-full flex-1 resize-none bg-transparent text-base leading-relaxed outline-none placeholder:text-muted-foreground"
                />
              </div>
              <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-t px-4 py-2 text-muted-foreground sm:px-6">
                <p>Terakhir diubah: {selected.updated}</p>
                {selected.state === "failed" ? (
                  <div className="flex items-center gap-2">
                    <p role="alert" className="text-destructive">
                      Gagal disimpan
                    </p>
                    <Button variant="outline" onClick={() => change(selected)}>
                      Coba lagi
                    </Button>
                  </div>
                ) : (
                  <p>
                    {selected.state === "saving"
                      ? "Menyimpan..."
                      : selected.state === "saved"
                        ? "Tersimpan"
                        : "Tersimpan otomatis"}
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="m-auto grid max-w-sm justify-items-center gap-4 p-6 text-center">
              <span
                aria-hidden
                className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground"
              >
                <NotebookPen className="size-6" />
              </span>
              <div>
                <p className="text-lg font-medium">Tulis ide pertama Anda</p>
                <p className="text-muted-foreground">
                  Ide bisnis, rencana, atau apa pun yang terpikirkan. Semuanya
                  tersimpan otomatis.
                </p>
              </div>
            </div>
          )}
        </section>
      </Card>
    </div>
  );
}

function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <fieldset className="flex items-center gap-2">
      <legend className="sr-only">Warna catatan</legend>
      {Object.entries(COLORS).map(([color, { label, dot }]) => (
        <label key={color} title={label} className="relative cursor-pointer">
          <input
            type="radio"
            name="color"
            aria-label={label}
            checked={color === value}
            onChange={() => onChange(color)}
            className="peer sr-only"
          />
          <span
            className={cn(
              "grid size-6 place-items-center rounded-full text-white peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
              dot,
            )}
          >
            {color === value && <Check aria-hidden className="size-3.5" />}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
