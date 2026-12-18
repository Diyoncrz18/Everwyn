import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Laporan | Everwyn" };

export default function Page() {
  return (
    <ComingSoon
      title="Laporan"
      summary="Ringkasan keuangan untuk pembukuan dan pajak."
      plans={[
        "Laba rugi per bulan dan per tahun",
        "Keuntungan per proyek dan per klien",
        "Ekspor data ke CSV atau PDF",
      ]}
    />
  );
}
