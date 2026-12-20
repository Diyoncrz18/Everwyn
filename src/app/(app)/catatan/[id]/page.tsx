import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { NoteBoard } from "@/components/note-board";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toDateString } from "@/lib/format";
import { withPreview } from "@/lib/link-preview-server";
import { BOX_COLUMNS, NO_BOX, NOTE_COLUMNS, toNote } from "@/lib/notes";
import { createClient } from "@/lib/supabase/server";
import { UUID } from "@/lib/utils";

export const metadata: Metadata = { title: "Isi kotak | Everwyn" };

export default function NoteBoxPage({ params }: PageProps<"/catatan/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      {params.then(({ id }) => (
        <Board id={id} />
      ))}
    </Suspense>
  );
}

async function Board({ id }: Awaited<PageProps<"/catatan/[id]">["params"]>) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  // Postgres rejects an id that is not a UUID, which would fail the notes query.
  if (id !== NO_BOX && !UUID.test(id)) return <NotFound />;

  // shortcut: the API returns at most 1000 rows, add paging before a box has more notes
  const query = supabase.from("notes").select(NOTE_COLUMNS);
  const [boxes, notes] = await Promise.all([
    supabase.from("note_boxes").select(BOX_COLUMNS).order("name"),
    (id === NO_BOX ? query.is("box_id", null) : query.eq("box_id", id))
      .order("pinned", { ascending: false })
      .order("updated_at", { ascending: false }),
  ]);
  if (boxes.error)
    throw new Error(`Gagal memuat kotak: ${boxes.error.message}`);
  const box = boxes.data.find((row) => row.id === id);
  if (!box && id !== NO_BOX) return <NotFound />;
  if (notes.error)
    throw new Error(`Gagal memuat catatan: ${notes.error.message}`);

  const today = toDateString(new Date());
  return (
    <NoteBoard
      box={box}
      boxes={boxes.data}
      notes={notes.data.map((note) => withPreview(toNote(note, today)))}
    />
  );
}

function NotFound() {
  return (
    <div className="grid justify-items-center gap-4 py-24 text-center">
      <h1 className="text-xl font-medium">Kotak tidak ditemukan</h1>
      <Link href="/catatan" className={buttonVariants({ variant: "outline" })}>
        Lihat semua kotak
      </Link>
    </div>
  );
}
