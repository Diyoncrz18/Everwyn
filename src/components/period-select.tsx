"use client";

import { useRouter } from "next/navigation";

import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { PERIODS } from "@/lib/cashflow";

export function PeriodSelect({ period }: { period: number }) {
  const router = useRouter();

  return (
    <NativeSelect
      aria-label="Periode keuangan"
      value={period}
      onChange={(event) =>
        router.push(`/?periode=${event.target.value}`, { scroll: false })
      }
    >
      {PERIODS.map((days) => (
        <NativeSelectOption key={days} value={days}>
          {days} hari terakhir
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
