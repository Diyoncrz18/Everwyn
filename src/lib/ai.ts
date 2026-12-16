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
  return messages.at(-1)?.role === "user" ? messages : null;
}

/** Reads the text out of a streamed answer (server-sent events). */
export async function* readReply(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder();
  let rest = "";
  for await (const chunk of body) {
    const lines = (rest + decoder.decode(chunk, { stream: true })).split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) yield* textOf(line);
  }
  yield* textOf(rest);
}

function* textOf(line: string) {
  const data = line.startsWith("data:") ? line.slice(5).trim() : "";
  if (!data || data === "[DONE]") return;

  const { error, choices } = JSON.parse(data);
  if (error) throw new AiError(errorMessage(502, data));
  const text: unknown = choices?.[0]?.delta?.content;
  if (typeof text === "string" && text) yield text;
}
