import type { InferToolOutput } from "ai";
import type { z } from "zod";

import type { createTools, newTransaction } from "./ai-tools.ts";
import { formatRupiah } from "./format.ts";

export type ChatMessage = { role: "user" | "assistant"; content: string };

/** Its message is written for the user. */
export class AiError extends Error {}

/** The address without a trailing slash, or null when it is not usable. */
export function parseBaseUrl(value: string, allowHttp: boolean) {
  if (!URL.canParse(value.trim())) return null;
  const url = new URL(value.trim());
  if (url.protocol !== "https:" && !(allowHttp && url.protocol === "http:"))
    return null;
  if (url.username || url.password || url.search || url.hash) return null;

  const path = url.pathname
    .replace(/\/(chat\/completions|models)\/?$/, "")
    .replace(/\/+$/, "");
  return url.origin + (path || "/v1");
}

/** 9router sends { error: { message } } or { error }, and HTML for a wrong path. */
export function errorMessage(status: number, body: string) {
  if (status === 401) return "Kunci API belum diisi atau salah.";

  let message: unknown;
  try {
    const { error } = JSON.parse(body);
    message = error?.message ?? error;
  } catch {
    if (status === 404) return "Alamat API salah. Biasanya diakhiri /v1.";
  }
  return typeof message === "string" && message
    ? `9router: ${message.slice(0, 300)}`
    : `9router menjawab galat ${status}.`;
}

export type NewTransaction = z.output<typeof newTransaction>;
export type CardOutput = InferToolOutput<
  ReturnType<typeof createTools>["addTransaction"]
>;

/** A transaction card in words, because the AI only gets the text of a chat. */
export function describeTransaction(
  { type, amount, category, note, occurredOn }: Omit<NewTransaction, "id">,
  status?: CardOutput["status"],
) {
  const state =
    status === "saved"
      ? "sudah disimpan"
      : status === "cancelled"
        ? "dibatalkan"
        : "belum disimpan";
  const details = [
    `${type === "income" ? "pemasukan" : "pengeluaran"} ${formatRupiah(amount)}`,
    category && `kategori "${category}"`,
    note && `catatan "${note}"`,
    `tanggal ${occurredOn}`,
  ];
  return `[Kartu transaksi, ${state}: ${details.filter(Boolean).join(", ")}]`;
}

const MAX_LENGTH = { user: 4_000, assistant: 50_000 };

/** The last 20 messages, or null when this is not a chat waiting for an answer. */
export function parseChat(body: unknown): ChatMessage[] | null {
  const list = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(list)) return null;

  const messages: ChatMessage[] = [];
  for (const item of list.slice(-20)) {
    const { role, content } = item ?? {};
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string" || !content.trim()) return null;
    if (content.length > MAX_LENGTH[role as ChatMessage["role"]]) return null;
    messages.push({ role, content });
  }
  // Some models refuse a chat that starts with an answer.
  if (messages[0]?.role === "assistant") messages.shift();
  return messages.at(-1)?.role === "user" ? messages : null;
}

/** Passes the reply on until it ends, and refuses one that never does. */
export function guardReply(maxBytes: number) {
  const decoder = new TextDecoder();
  let size = 0;
  let end = "\n";
  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      // The server can be anyone's, so what it sends must not fill the memory.
      size += chunk.length;
      if (size > maxBytes) throw new AiError("Jawaban AI terlalu panjang.");
      controller.enqueue(chunk);
      // Some servers keep the connection open after this.
      end += decoder.decode(chunk, { stream: true });
      if (/\ndata: ?\[DONE\]/.test(end)) controller.terminate();
      end = end.slice(-20);
    },
  });
}
