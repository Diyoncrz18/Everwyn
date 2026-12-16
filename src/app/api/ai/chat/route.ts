import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  toUIMessageStream,
} from "ai";

import { AiError, parseChat } from "@/lib/ai";
import { createAssistant, explain, loadAi } from "@/lib/ai-server";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 300;

/** Answers { messages } with a stream of AI SDK message parts, or with the reason as plain text. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) return fail(401, "Sesi Anda berakhir. Masuk lagi.");

  const messages = parseChat(await request.json().catch(() => null));
  if (!messages)
    return fail(400, "Pesan kosong atau lebih dari 4.000 karakter.");

  const loaded = await loadAi();
  if ("problem" in loaded) return fail(409, loaded.problem);

  const { stream } = await createAssistant(loaded.ai, supabase).stream({
    messages,
    abortSignal: request.signal,
  });
  return createUIMessageStreamResponse({
    stream: createUIMessageStream({
      async execute({ writer }) {
        let answered = false;
        for await (const chunk of toUIMessageStream({
          stream,
          sendReasoning: false,
          onError: explain,
        })) {
          // Text before a look-up is not the answer yet.
          if (chunk.type === "start-step") answered = false;
          if (chunk.type === "error" || chunk.type === "abort") answered = true;
          if (chunk.type === "text-delta" && chunk.delta.trim())
            answered = true;
          // The card is the answer, the AI waits for the user after it.
          if (
            chunk.type === "tool-input-available" &&
            chunk.toolName === "addTransaction"
          )
            answered = true;
          writer.write(chunk);
        }
        if (!answered) throw new AiError("AI tidak memberi jawaban.");
      },
      // Left alone, a broken connection would be logged with the user's data in it.
      onError: explain,
    }),
    headers: { "Cache-Control": "no-store" },
  });
}

const fail = (status: number, message: string) =>
  new Response(message, { status });
