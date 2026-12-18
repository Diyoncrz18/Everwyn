import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Utang piutang | Everwyn" };

export default function Page() {
  return (
    <ComingSoon
      title="Utang piutang"
      summary="Siapa berutang kepada siapa, berapa jumlahnya, dan kapan harus dibayar."
      plans={[
        "Catat utang dan piutang beserta nama orangnya",
        "Tanggal jatuh tempo dan pengingatnya di Jadwal",
        "Catat cicilan sampai lunas",
        "Total yang masih harus dibayar dan yang belum diterima",
      ]}
    />
  );
}
