"use client";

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

const compact = new Intl.NumberFormat("id-ID", { notation: "compact" });

export function CashflowChart({
  data,
}: {
  data: { label: string; range: string; income: number; expense: number }[];
}) {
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
        <BarStack radius={6}>
          <Bar dataKey="income" fill="var(--color-income)" />
          <Bar dataKey="expense" fill="var(--color-expense)" />
        </BarStack>
      </BarChart>
    </ChartContainer>
  );
}
