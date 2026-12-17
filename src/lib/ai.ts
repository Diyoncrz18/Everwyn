import type { InferToolInput, InferToolOutput } from "ai";

import type { createTools } from "./ai-tools.ts";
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

type Tools = ReturnType<typeof createTools>;
export type CardOutput = InferToolOutput<Tools["addTransaction"]>;
/** Something new that the AI prepared, and that only the user can save. */
export type PreparedCard = {
  [Name in Extract<keyof Tools, `add${string}`>]: {
    type: `tool-${Name}`;
    input: InferToolInput<Tools[Name]>;
    output?: CardOutput;
  };
}[Extract<keyof Tools, `add${string}`>];

const stateOf = ({ output }: PreparedCard) =>
  output?.status === "saved"
    ? "Sudah disimpan"
    : output?.status === "cancelled"
      ? "Dibatalkan"
      : "Belum disimpan";

/** What a card is about, in a few words. */
export function nameCard({ type, input }: PreparedCard) {
  switch (type) {
    case "tool-addTransaction":
      return `${input.type === "income" ? "pemasukan" : "pengeluaran"} ${formatRupiah(input.amount)}`;
    case "tool-addMeeting":
      return `meeting "${input.title}"`;
    case "tool-addNote":
      return `catatan "${input.title || input.content.split("\n")[0].slice(0, 60)}"`;
  }
}

/** A card in the chat history, for the user. */
export const previewCard = (card: PreparedCard) =>
  `${stateOf(card)}: ${nameCard(card)}`;

/** A card in words for the AI, which only gets the text of a chat. */
export function describeCard(card: PreparedCard) {
  const [kind, details] = detailsOf(card);
  return `[Kartu ${kind}, ${stateOf(card).toLowerCase()}: ${[nameCard(card), ...details].filter(Boolean).join(", ")}]`;
}

function detailsOf({ type, input }: PreparedCard) {
  switch (type) {
    case "tool-addTransaction":
      return [
        "transaksi",
        [
          input.category && `kategori "${input.category}"`,
          input.note && `catatan "${input.note}"`,
          `tanggal ${input.occurred_on}`,
        ],
      ] as const;
    case "tool-addMeeting":
      return [
        "meeting",
        [
          `tanggal ${input.date}`,
          `jam ${input.start} sampai ${input.end}`,
          input.location && `lokasi "${input.location}"`,
          input.notes && `catatan "${input.notes}"`,
        ],
      ] as const;
    case "tool-addNote":
      return [
        "catatan",
        [
          `isi "${input.content}"`,
          input.tags && `tag "${input.tags}"`,
          input.box && `kotak "${input.box}"`,
        ],
      ] as const;
  }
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
