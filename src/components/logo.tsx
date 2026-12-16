import { cn } from "@/lib/utils";

/** The left page, shaped like an E. */
export const LEFT_PAGE =
  "M10 10 57.5 52V65.67L25 36.93V45.43L57.5 74.17V87.83L25 59.1V67.6L57.5 96.33V110L10 68Z";
export const RIGHT_PAGE = "M62.5 52 110 10V68L62.5 110Z";

/** The Everwyn mark: an open book shaped like a V, its left page an E.
 * The same paths are in src/app/icon.svg. */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground",
        className,
      )}
    >
      <svg viewBox="10 10 100 100" fill="currentColor" className="size-3/4">
        <path d={LEFT_PAGE} />
        <path d={RIGHT_PAGE} />
      </svg>
    </span>
  );
}
