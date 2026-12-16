import { CARD } from "@/components/dashboard-card";
import { Card } from "@/components/ui/card";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

export function MoneySummary({
  income,
  expense,
}: {
  income: number;
  expense: number;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {[
        { label: "Pemasukan", value: income },
        { label: "Pengeluaran", value: expense },
        { label: "Selisih", value: income - expense },
      ].map(({ label, value }) => (
        <Card key={label} className={cn(CARD, "gap-1 px-6")}>
          <p>{label}</p>
          <p className="text-2xl font-semibold">{formatRupiah(value)}</p>
        </Card>
      ))}
    </div>
  );
}
