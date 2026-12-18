import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Tagihan | Everwyn" };

export default function Page() {
  return (
    <ComingSoon
      title="Tagihan"
      summary="Tagihan rutin dan langganan dengan tanggal jatuh tempo, supaya tidak ada yang terlewat."
      plans={[
        "Catat tagihan bulanan seperti listrik, internet, sewa, dan aplikasi berbayar",
        "Pengingat jatuh tempo muncul di Jadwal",
        "Tandai lunas, lalu pengeluarannya tercatat otomatis di Keuangan",
        "Total tagihan bulan ini dan yang belum dibayar",
      ]}
    />
  );
}
