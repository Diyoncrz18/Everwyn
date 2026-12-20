import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AiChat } from "@/components/ai-chat";
import { Skeleton } from "@/components/ui/skeleton";
import { loadAi } from "@/lib/ai-server";
import { greeting } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "AI | Everwyn" };

export default function AiPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      <Ai />
    </Suspense>
  );
}

async function Ai() {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");
  const loaded = await loadAi();

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-medium">AI</h1>
      <AiChat
        // Next.js keeps hidden pages, so another user must start empty.
        key={auth.claims.sub}
        welcome={greeting(new Date())}
        {...("problem" in loaded ? loaded : { model: loaded.ai.model })}
      />
    </div>
  );
}
