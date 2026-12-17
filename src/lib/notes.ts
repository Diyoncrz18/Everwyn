import type { Tables } from "./database.types.ts";
import { toDateString } from "./format.ts";
import type { LinkPreview } from "./link-preview.ts";

export const NOTE_COLUMNS =
  "id, box_id, title, content, color, tags, pinned, archived, updated_at";
export const BOX_COLUMNS = "id, name, icon, color, pinned";

/** Address of the page with the notes that are in no box. */
export const NO_BOX = "tanpa-kotak";

export type NoteBox = Pick<
  Tables<"note_boxes">,
  "id" | "name" | "icon" | "color" | "pinned"
>;

type NoteRow = Pick<
  Tables<"notes">,
  | "id"
  | "box_id"
  | "title"
  | "content"
  | "color"
  | "tags"
  | "pinned"
  | "archived"
  | "updated_at"
>;

export type Note = Omit<NoteRow, "updated_at"> & {
  /** The day it last changed, ready to show. */
  updated: string;
  /** Only for a link, and only where the page fetched it. */
  preview?: Promise<LinkPreview> | null;
};

export function toNote({ updated_at, ...note }: NoteRow, today: string): Note {
  return {
    ...note,
    updated: formatAgo(toDateString(new Date(updated_at)), today),
  };
}

const ago = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });

/** "Kemarin", "2 minggu yang lalu", from two YYYY-MM-DD dates. */
export function formatAgo(day: string, today: string) {
  const days = Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000);
  const [count, unit] =
    days < 7
      ? [days, "day" as const]
      : days < 30
        ? [Math.floor(days / 7), "week" as const]
        : days < 365
          ? [Math.floor(days / 30), "month" as const]
          : [Math.floor(days / 365), "year" as const];
  const label = ago.format(-count, unit);
  return label[0].toUpperCase() + label.slice(1);
}

/** The address of a note that is nothing but a web link. */
export function linkOf(content: string) {
  const value = content.trim();
  return /^https?:\/\/\S+$/i.test(value) && URL.canParse(value)
    ? new URL(value)
    : null;
}

/** Lowercase, so that the same tag always counts as one. */
export const parseTags = (value: string) => [
  ...new Set(
    value
      .toLowerCase()
      .split(",")
      .map((tag) =>
        tag
          .replace(/^[\s#]+/, "")
          .trim()
          .replace(/\s+/g, " "),
      )
      .filter(Boolean),
  ),
];

/** Whether the title, text or a tag contains the lowercase search text. */
export const matches = (
  { title, content, tags }: Pick<Note, "title" | "content" | "tags">,
  search: string,
) => [title, content, ...tags].join("\n").toLowerCase().includes(search);
