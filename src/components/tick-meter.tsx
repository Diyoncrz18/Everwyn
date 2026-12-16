import { segmentAt } from "@/lib/cashflow";

/** Solid to faint, in segment order. Ticks outside every segment use the last. */
const STROKES = [
  "stroke-foreground",
  "stroke-foreground/50",
  "stroke-foreground/20",
];
export const SEGMENT_BG = [
  "bg-foreground",
  "bg-foreground/50",
  "bg-foreground/20",
];

const strokeAt = (position: number, shares: number[]) =>
  STROKES[segmentAt(position, shares)] ?? "stroke-foreground/10";

export function TickBar({ shares }: { shares: number[] }) {
  const ticks = 60;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${ticks * 5} 20`}
      preserveAspectRatio="none"
      className="h-6 w-full"
    >
      {Array.from({ length: ticks }, (_, index) => (
        <line
          key={index}
          x1={index * 5 + 2.5}
          x2={index * 5 + 2.5}
          y1={0}
          y2={20}
          strokeWidth={2.5}
          className={strokeAt((index + 0.5) / ticks, shares)}
        />
      ))}
    </svg>
  );
}

export function TickDial({ shares }: { shares: number[] }) {
  const ticks = 60;
  return (
    <svg aria-hidden viewBox="0 0 200 200" className="size-full">
      {Array.from({ length: ticks }, (_, index) => (
        <line
          key={index}
          x1={100}
          x2={100}
          y1={4}
          y2={18}
          strokeWidth={3}
          strokeLinecap="round"
          transform={`rotate(${(index * 360) / ticks} 100 100)`}
          className={strokeAt((index + 0.5) / ticks, shares)}
        />
      ))}
    </svg>
  );
}

/** Small bars around a zero line, with the last one emphasized. */
export function TickTrend({
  values,
  title,
}: {
  values: number[];
  title: string;
}) {
  const height = 32;
  const top = Math.max(0, ...values);
  const scale = height / (top - Math.min(0, ...values) || 1);
  return (
    <svg
      role="img"
      viewBox={`0 0 ${values.length * 9} ${height}`}
      className="h-8 shrink-0"
    >
      <title>{title}</title>
      {values.map((value, index) => (
        <rect
          key={index}
          x={index * 9 + 3}
          y={Math.min((top - Math.max(value, 0)) * scale, height - 1)}
          width={3}
          height={Math.max(Math.abs(value) * scale, 1)}
          className={
            index === values.length - 1
              ? "fill-foreground"
              : "fill-foreground/25"
          }
        />
      ))}
    </svg>
  );
}
