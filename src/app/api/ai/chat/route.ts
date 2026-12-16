import { parseChat } from "@/lib/ai";
import { askAi, explain, loadAi } from "@/lib/ai-server";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 300;

/** Answers { messages } with plain text while it is being written, or with { error }. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) return fail(401, "Sesi Anda berakhir. Masuk lagi.");

  const messages = parseChat(await request.json().catch(() => null));
  if (!messages)
    return fail(400, "Pesan kosong atau lebih dari 4.000 karakter.");

  const loaded = await loadAi();
  if ("problem" in loaded) return fail(409, loaded.problem);

  try {
    const reply = await askAi(loaded.ai, messages, request.signal);
    return new Response(streamOf(reply), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return fail(502, explain(error));
  }
}

const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

function streamOf(reply: AsyncGenerator<string>) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await reply.next();
        if (done) controller.close();
        else controller.enqueue(encoder.encode(value));
      } catch (error) {
        // Breaks the connection, so the page can tell that the answer is not complete.
        controller.error(error);
      }
    },
    async cancel() {
      await reply.return(undefined);
    },
  });
}
