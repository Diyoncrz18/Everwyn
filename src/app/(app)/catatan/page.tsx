import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { NotesApp } from "@/components/notes-app";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDay, toDateString } from "@/lib/format";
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
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  // shortcut: the API returns at most 1000 rows, add paging before there are more notes
  const { data, error } = await supabase
    .from("notes")
    .select("id, title, content, color, updated_at")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`Gagal memuat catatan: ${error.message}`);

  const today = toDateString(new Date());
  return (
    <NotesApp
      saved={data.map(({ updated_at, ...note }) => {
        const day = toDateString(new Date(updated_at));
        return {
          ...note,
          updated:
            day === today
              ? "Hari ini"
              : formatDay(day, { dateStyle: "medium" }),
        };
      })}
    />
  );
}
