"use client";

import { useState } from "react";

import { CashflowChart, type CashflowBar } from "@/components/cashflow-chart";
import { Legend } from "@/components/stats";
import { SEGMENT_BG } from "@/components/tick-meter";
import { Button } from "@/components/ui/button";
import { formatRupiah } from "@/lib/format";

/** The chart with buttons to switch between the given ranges. */
export function CashflowTrend({
  views,
}: {
  views: { label: string; bars: CashflowBar[] }[];
}) {
  const [label, setLabel] = useState(views[0].label);
  const { bars } = views.find((view) => view.label === label) ?? views[0];
  const net = bars.reduce((sum, bar) => sum + bar.income - bar.expense, 0);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-muted-foreground">Selisih kas {label}</p>
          <p className="text-2xl font-semibold">{formatRupiah(net)}</p>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          <div
            role="group"
            aria-label="Rentang grafik"
            className="flex gap-1 rounded-lg bg-muted p-1"
          >
            {views.map((view) => (
              <Button
                key={view.label}
                size="sm"
                variant={view.label === label ? "outline" : "ghost"}
                aria-pressed={view.label === label}
                onClick={() => setLabel(view.label)}
              >
                {view.label}
              </Button>
            ))}
          </div>
          <div className="flex gap-4 text-xs">
            <Legend className={SEGMENT_BG[0]}>Pemasukan</Legend>
            <Legend className={SEGMENT_BG[1]}>Pengeluaran</Legend>
          </div>
        </div>
      </div>
      {bars.some(({ income, expense }) => income || expense) ? (
        <CashflowChart data={bars} striped />
      ) : (
        <p className="grid h-72 place-items-center text-center text-muted-foreground">
          Belum ada transaksi di rentang ini.
        </p>
      )}
    </>
  );
}
