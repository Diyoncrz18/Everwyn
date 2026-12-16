import type { Tables } from "./database.types.ts";
import { formatDay, toDateString } from "./format.ts";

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
};

export function toNote({ updated_at, ...note }: NoteRow, today: string): Note {
  const day = toDateString(new Date(updated_at));
  return {
    ...note,
    updated:
      day === today ? "Hari ini" : formatDay(day, { dateStyle: "medium" }),
  };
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
