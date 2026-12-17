import "server-only";

import { cacheLife } from "next/cache";

import { parsePreview, type LinkPreview } from "@/lib/link-preview";
import { linkOf } from "@/lib/notes";
import { isPublicHost } from "@/lib/public-address";

// YouTube puts its tags after about 830 kB of scripts.
const MAX_BYTES = 1_000_000;

/** Gives each note that is a web link the promise of its preview. */
export const withPreview = <T extends { content: string }>(note: T) => {
  const link = linkOf(note.content);
  return { ...note, preview: link ? getPreview(link.href) : null };
};

/** Empty when the page cannot be read, so the card shows the bare link. */
async function getPreview(address: string): Promise<LinkPreview> {
  "use cache";
  cacheLife("days");

  try {
    const signal = AbortSignal.timeout(5000);
    let url = new URL(address);
    for (let hop = 0; hop < 4; hop++) {
      // The name is looked up again to connect, so it could point inside by
      // then. Over https on port 443 that server would still need a valid
      // certificate for the name, and only https servers get the handshake.
      if (
        url.protocol !== "https:" ||
        url.port !== "" ||
        !(await isPublicHost(url.hostname))
      )
        return {};
      const response = await fetch(url, {
        // Each address a redirect leads to is checked again above.
        redirect: "manual",
        signal,
        headers: {
          accept: "text/html",
          "user-agent": "Mozilla/5.0 (compatible; Everwyn link preview)",
        },
      });
      const next = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && next) {
        await response.body?.cancel();
        url = new URL(next, url);
        continue;
      }
      if (
        !response.ok ||
        !/text\/html/i.test(response.headers.get("content-type") ?? "")
      ) {
        await response.body?.cancel();
        return {};
      }
      return parsePreview(await readStart(response), url.href);
    }
  } catch {
    // A page that is slow, missing or refuses robots just has no preview.
  }
  return {};
}

/** The first MAX_BYTES of the page, which is where its head is. */
async function readStart(response: Response) {
  const reader = response.body!.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  await reader.cancel();
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, MAX_BYTES));
}
