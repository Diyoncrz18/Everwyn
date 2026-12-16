import { ChartPie, Wallet } from "lucide-react";

import { DashboardCard } from "@/components/dashboard-card";
import { Change } from "@/components/stats";
import { SEGMENT_BG, TickDial } from "@/components/tick-meter";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Takes at most three categories, the number of shades in the dial. */
export function ExpenseCard({
  categories,
  expense,
  previous,
  note,
  className,
}: {
  categories: { category: string; total: number }[];
  expense: number;
  previous: number;
  note: string;
  className?: string;
}) {
  return (
    <DashboardCard
      title="Pengeluaran per kategori"
      icon={ChartPie}
      className={className}
      contentClassName="flex flex-col justify-between gap-6 p-6"
    >
      <div className="relative mx-auto aspect-square w-full max-w-60">
        <TickDial shares={categories.map(({ total }) => total / expense)} />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
          <span className="rounded-full bg-muted p-2.5">
            <Wallet className="size-4" />
          </span>
          <p className="text-xs text-muted-foreground">Total pengeluaran</p>
          <p className="text-lg font-semibold">{formatRupiah(expense)}</p>
        </div>
      </div>
      <div className="space-y-3">
        <Change
          current={expense}
          previous={previous}
          note={note}
          lowerIsBetter
        />
        <ul className="space-y-3">
          {categories.map(({ category, total }, index) => (
            <li key={category} className="flex items-center gap-3">
              <span
                aria-hidden
                className={cn("h-4 w-1 rounded-full", SEGMENT_BG[index])}
              />
              <span className="min-w-0 flex-1 truncate">{category}</span>
              <span className="font-medium">{formatRupiah(total)}</span>
              <span className="w-9 text-right text-muted-foreground">
                {Math.round((total / expense) * 100)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </DashboardCard>
  );
}
