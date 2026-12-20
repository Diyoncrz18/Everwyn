import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { NoteBoxes } from "@/components/note-boxes";
import { Skeleton } from "@/components/ui/skeleton";
import { toDateString } from "@/lib/format";
import { BOX_COLUMNS, NOTE_COLUMNS, toNote } from "@/lib/notes";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Catatan | Everwyn" };

export default function NotesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      <Notes />
    </Suspense>
  );
}

async function Notes() {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  // shortcut: the API returns at most 1000 rows, add paging before there are more notes
  const [boxes, notes] = await Promise.all([
    supabase
      .from("note_boxes")
      .select(BOX_COLUMNS)
      .order("pinned", { ascending: false })
      .order("name"),
    supabase
      .from("notes")
      .select(NOTE_COLUMNS)
      .order("pinned", { ascending: false })
      .order("updated_at", { ascending: false }),
  ]);
  const error = boxes.error ?? notes.error;
  if (error) throw new Error(`Gagal memuat catatan: ${error.message}`);

  const today = toDateString(new Date());
  return (
    <NoteBoxes
      boxes={boxes.data ?? []}
      notes={(notes.data ?? []).map((note) => toNote(note, today))}
    />
  );
}
