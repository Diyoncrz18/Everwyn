import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Anggaran | Everwyn" };

export default function Page() {
  return (
    <ComingSoon
      title="Anggaran"
      summary="Batas belanja per kategori setiap bulan, supaya pengeluaran tetap sesuai rencana."
      plans={[
        "Atur batas belanja per kategori, misalnya makan Rp 2.000.000 per bulan",
        "Lihat sisa anggaran dari pengeluaran yang dicatat di Keuangan",
        "Tanda peringatan saat anggaran hampir habis",
        "Ringkasan sisa anggaran di Dasbor",
      ]}
    />
  );
}
