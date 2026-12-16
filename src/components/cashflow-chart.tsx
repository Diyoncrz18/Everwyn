"use client";

import { useId } from "react";
import { Bar, BarChart, BarStack, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const config = {
  income: { label: "Pemasukan", color: "var(--foreground)" },
  expense: {
    label: "Pengeluaran",
    color: "color-mix(in oklch, var(--foreground) 50%, var(--background))",
  },
} satisfies ChartConfig;

export type CashflowBar = {
  label: string;
  range: string;
  income: number;
  expense: number;
};

const STRIPE = 6;

const compact = new Intl.NumberFormat("id-ID", { notation: "compact" });

export function CashflowChart({
  data,
  striped = false,
}: {
  data: CashflowBar[];
  /** Striped bars next to each other instead of stacked ones. */
  striped?: boolean;
}) {
  const id = useId();
  const bar = {
    mask: `url(#${id}-mask)`,
    // Keeps a small amount visible next to a large one.
    minPointSize: (value: unknown) => (value ? STRIPE : 0),
  };

  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full">
      <BarChart data={data} maxBarSize={30}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
        />
        <YAxis
          width={52}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value: number) => compact.format(value)}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => payload[0]?.payload.range}
            />
          }
        />
        {striped ? (
          <>
            <defs>
              <pattern
                id={`${id}-stripes`}
                width={STRIPE}
                height={STRIPE}
                patternUnits="userSpaceOnUse"
              >
                <rect width={STRIPE} height={STRIPE - 2} fill="white" />
              </pattern>
              <mask
                id={`${id}-mask`}
                x={0}
                y={0}
                width="100%"
                height="100%"
                maskUnits="userSpaceOnUse"
              >
                <rect width="100%" height="100%" fill={`url(#${id}-stripes)`} />
              </mask>
            </defs>
            <Bar dataKey="income" fill="var(--color-income)" {...bar} />
            <Bar dataKey="expense" fill="var(--color-expense)" {...bar} />
          </>
        ) : (
          <BarStack radius={6}>
            <Bar dataKey="income" fill="var(--color-income)" />
            <Bar dataKey="expense" fill="var(--color-expense)" />
          </BarStack>
        )}
      </BarChart>
    </ChartContainer>
  );
}
