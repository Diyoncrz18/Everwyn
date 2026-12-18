import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Target tabungan | Everwyn" };

export default function Page() {
  return (
    <ComingSoon
      title="Target tabungan"
      summary="Tujuan menabung dengan jumlah dan tenggat waktu, beserta progresnya."
      plans={[
        "Buat target seperti dana darurat atau beli laptop",
        "Catat setoran dan lihat progres menuju target",
        "Perkiraan kapan target tercapai dari rata-rata setoran",
      ]}
    />
  );
}
