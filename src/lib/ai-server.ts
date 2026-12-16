import "server-only";

import { lookup } from "node:dns/promises";

import {
  AiError,
  errorMessage,
  parseBaseUrl,
  readReply,
  readText,
  type ChatMessage,
} from "@/lib/ai";
import { isPublicAddress } from "@/lib/public-address";
import { decrypt } from "@/lib/secret";
import { createClient } from "@/lib/supabase/server";

type Ai = { baseUrl: string; model: string; apiKey: string | null };

// Anyone who may sign up can enter an address, and plain http reaches the host's own network.
export const allowHttp =
  process.env.NODE_ENV !== "production" || process.env.AI_ALLOW_HTTP === "1";

export const HTTPS_ONLY =
  "Situs online hanya bisa memakai alamat https. Alamat localhost hanya jalan saat Everwyn dibuka di komputer yang sama.";

const SYSTEM_PROMPT =
  "Anda asisten di aplikasi Everwyn. Jawab singkat dalam bahasa yang dipakai pengguna, dengan teks biasa tanpa Markdown. Anda tidak bisa melihat data keuangan, jadwal, proyek, atau catatan pengguna. Katakan itu kalau ditanya.";

export const EXAMPLE_URL = allowHttp
  ? "http://localhost:20128/v1"
  : "https://9router.contoh.com/v1";

/** A saved key only opens for the same user and server. */
export const keyContext = (userId: string, baseUrl: string) =>
  `${userId} ${new URL(baseUrl).origin}`;

/** The signed-in user's connection, or why it cannot be used. */
export async function loadAi(): Promise<{ ai: Ai } | { problem: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_settings")
    .select("user_id, base_url, model, api_key")
    .maybeSingle();
  if (error) return { problem: `Gagal memuat pengaturan AI: ${error.message}` };
  if (!data) return { problem: "AI belum diatur." };

  // Checked again because users can write their row without the form.
  const baseUrl = parseBaseUrl(data.base_url, allowHttp);
  if (!baseUrl) return { problem: HTTPS_ONLY };

  const apiKey =
    data.api_key &&
    decrypt(
      data.api_key,
      process.env.AI_KEY_SECRET ?? "",
      keyContext(data.user_id, baseUrl),
    );
  if (data.api_key && !apiKey)
    return {
      problem:
        "Kunci API tersimpan tidak bisa dibaca lagi. Isi ulang di Pengaturan.",
    };
  return { ai: { baseUrl, model: data.model, apiKey } };
}

/** Waits for the first text, so anything that fails before it throws here. */
export async function askAi(
  ai: Ai,
  messages: ChatMessage[],
  signal: AbortSignal,
): Promise<AsyncGenerator<string>> {
  const response = await request(ai, "/chat/completions", {
    method: "POST",
    body: JSON.stringify({
      model: ai.model,
      stream: true,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
    }),
    signal,
  });
  if (!response.ok || !response.body)
    throw new AiError(
      errorMessage(response.status, await readText(response.body)),
    );

  const reply = readReply(response.body);
  const first = await reply.next();
  if (first.done) throw new AiError("AI tidak memberi jawaban.");
  return resume(first.value, reply);
}

async function* resume(first: string, rest: AsyncGenerator<string>) {
  try {
    yield first;
    yield* rest;
  } finally {
    // Closes the connection when the reader stops early.
    await rest.return(undefined);
  }
}

/** Only suggestions: 9router also lists models that are not connected. */
export async function listModels(ai: Ai): Promise<string[]> {
  try {
    const response = await request(ai, "/models", {
      signal: AbortSignal.timeout(5_000),
    });
    const { data } = JSON.parse(await readText(response.body));
    return [...new Set<string>(data.map(({ id }: { id: string }) => id))];
  } catch {
    return [];
  }
}

/** What went wrong, in words for the user. */
export function explain(error: unknown) {
  if (error instanceof AiError) return error.message;
  if (error instanceof Error && error.name === "TimeoutError")
    return "9router terlalu lama menjawab. Coba lagi.";
  return "Tidak bisa menghubungi 9router. Pastikan programnya berjalan dan alamatnya benar.";
}

async function request(
  { baseUrl, apiKey }: Ai,
  path: string,
  init: RequestInit,
) {
  if (!allowHttp) await refuseInternal(new URL(baseUrl).hostname);
  return fetch(baseUrl + path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(apiKey && { Authorization: `Bearer ${apiKey}` }),
    },
    // A redirect could lead to an address that was never checked.
    redirect: "error",
  });
}

// The name could change its address after this check, but the server it then
// reaches would still need a valid certificate for that name.
async function refuseInternal(hostname: string) {
  const addresses = await lookup(hostname.replace(/^\[|\]$/g, ""), {
    all: true,
  });
  if (!addresses.every(({ address }) => isPublicAddress(address)))
    throw new AiError(
      "Alamat ini mengarah ke jaringan internal server, jadi tidak bisa dipakai dari situs online.",
    );
}
