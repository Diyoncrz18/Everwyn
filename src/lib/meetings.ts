import type { Category, Meeting } from "@/components/forms";
import { toLocal } from "@/lib/format";

export const MEETING_COLUMNS =
  "id, title, location, notes, category_id, project_id, starts_at, ends_at";

/** Splits the timestamps into the app's local date and times. */
export function toMeeting(
  {
    starts_at,
    ends_at,
    category_id,
    ...row
  }: Pick<Meeting, "id" | "title" | "location" | "notes" | "project_id"> & {
    starts_at: string;
    ends_at: string;
    category_id: string | null;
  },
  categories: Category[],
): Meeting {
  const { date, time } = toLocal(starts_at);
  return {
    ...row,
    date,
    start: time,
    end: toLocal(ends_at).time,
    category: categories.find(({ id }) => id === category_id),
  };
}
