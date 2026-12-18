export const GOOD = "bg-teal-600/10 text-teal-700 dark:text-teal-400";
export const WARN = "bg-amber-600/10 text-amber-700 dark:text-amber-400";
export const BAD = "bg-rose-600/10 text-rose-700 dark:text-rose-400";

export const PROJECT_STATUS: Record<
  string,
  { label: string; className: string }
> = {
  planned: { label: "Direncanakan", className: "bg-muted text-foreground" },
  active: { label: "Berjalan", className: GOOD },
  on_hold: {
    label: "Ditunda",
    className: "bg-orange-600/10 text-orange-700 dark:text-orange-400",
  },
  done: { label: "Selesai", className: "bg-muted text-foreground" },
};

/** A finished project is never late. */
export const isLate = (
  { status, due_date }: { status: string; due_date: string | null },
  today: string,
) => status !== "done" && !!due_date && due_date < today;
