/** What a page says about itself, for the card of a link note. */
export type LinkPreview = {
  title?: string;
  description?: string;
  /** Always an https address. */
  image?: string;
  site?: string;
};

const NAMES: Record<string, keyof LinkPreview> = {
  "og:title": "title",
  "twitter:title": "title",
  "og:description": "description",
  "twitter:description": "description",
  description: "description",
  "og:image": "image",
  "og:image:secure_url": "image",
  "twitter:image": "image",
  "og:site_name": "site",
};
const LIMITS = { title: 200, description: 300, image: 2000, site: 100 };

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};
const decode = (text: string) =>
  text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
    if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? entity;
    const point = Number.parseInt(code.slice(2), 16);
    const value = code[1] === "x" ? point : Number(code.slice(1));
    return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : "";
  });

/** Reads the Open Graph and other meta tags in the head of a page. */
export function parsePreview(html: string, pageUrl: string): LinkPreview {
  const head = html.split(/<\/head>/i)[0];
  const found: Record<string, string> = {};
  for (const [tag] of head.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes: Record<string, string> = {};
    for (const [, name, ...values] of tag.matchAll(
      /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g,
    ))
      attributes[name.toLowerCase()] = values.find((v) => v !== undefined)!;
    const key =
      NAMES[(attributes.property ?? attributes.name ?? "").toLowerCase()];
    if (key && attributes.content) found[key] ??= attributes.content;
  }
  found.title ??= head.match(/<title[^>]*>([^<]*)/i)?.[1] ?? "";

  const preview: LinkPreview = {};
  for (const key of ["title", "description", "image", "site"] as const) {
    let value = decode(found[key] ?? "")
      .replace(/\s+/g, " ")
      .trim();
    if (key === "image") value = httpsAddress(value, pageUrl);
    if (value) preview[key] = value.slice(0, LIMITS[key]);
  }
  return preview;
}

function httpsAddress(value: string, base: string) {
  const url = value && URL.parse(value, base);
  return url && url.protocol === "https:" && url.hostname ? url.href : "";
}
