import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Rekening | Everwyn" };

export default function Page() {
  return (
    <ComingSoon
      title="Rekening"
      summary="Saldo setiap rekening bank, uang tunai, dan dompet digital di satu tempat."
      plans={[
        "Daftar rekening bank, uang tunai, dan dompet digital",
        "Saldo setiap rekening dihitung dari transaksi yang dicatat",
        "Catat pindah uang antar rekening tanpa dihitung sebagai pengeluaran",
        "Pilih rekening saat mencatat transaksi di Keuangan",
      ]}
    />
  );
}
