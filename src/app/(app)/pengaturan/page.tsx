import { Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AiSettings } from "@/components/ai-settings";
import { DashboardCard } from "@/components/dashboard-card";
import { Skeleton } from "@/components/ui/skeleton";
import { AI_COLUMNS, aiFrom, EXAMPLE_URL, listModels } from "@/lib/ai-server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pengaturan | Everwyn" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[30rem] w-full max-w-2xl" />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const { data, error } = await supabase
    .from("ai_settings")
    .select(AI_COLUMNS)
    .maybeSingle();
  if (error) throw new Error(`Gagal memuat pengaturan: ${error.message}`);
  const loaded = aiFrom(data);

  return (
    <div className="grid max-w-2xl gap-4">
      <h1 className="text-xl font-medium">Pengaturan</h1>
      <DashboardCard title="Koneksi AI" icon={Sparkles} contentClassName="p-6">
        <AiSettings
          // Next.js keeps hidden pages, so another user must start empty.
          key={auth.claims.sub}
          example={EXAMPLE_URL}
          saved={
            data
              ? {
                  baseUrl: data.base_url,
                  model: data.model,
                  // The key itself never leaves the server.
                  hasKey: Boolean(data.api_key),
                }
              : undefined
          }
        />
        {/* Streamed in later, so the page does not wait for 9router. */}
        {"ai" in loaded && (
          <Suspense fallback={null}>
            {/* Only the model names reach this component, never the key. */}
            <ModelOptions models={listModels(loaded.ai)} />
          </Suspense>
        )}
      </DashboardCard>
    </div>
  );
}

async function ModelOptions({ models }: { models: Promise<string[]> }) {
  return (
    <datalist id="ai-models">
      {(await models).map((model) => (
        <option key={model} value={model} />
      ))}
    </datalist>
  );
}
