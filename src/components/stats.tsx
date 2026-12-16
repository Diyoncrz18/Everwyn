import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { percentChange } from "@/lib/cashflow";
import { BAD, GOOD } from "@/lib/project-status";
import { cn } from "@/lib/utils";

export function Legend({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className={cn("size-2 rounded-full", className)} />
      {children}
    </span>
  );
}

export function Change({
  current,
  previous,
  note,
  lowerIsBetter = false,
}: {
  current: number;
  previous: number;
  note: string;
  lowerIsBetter?: boolean;
}) {
  const change = percentChange(current, previous);
  if (change === null) return null;
  const tone =
    change === 0
      ? "bg-muted text-foreground"
      : change > 0 !== lowerIsBetter
        ? GOOD
        : BAD;

  return (
    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <Badge className={tone}>
        {change > 0 && "+"}
        {change}%
      </Badge>
      {note}
    </p>
  );
}
