import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Faktur | Everwyn" };

export default function Page() {
  return (
    <ComingSoon
      title="Faktur"
      summary="Tagihan untuk klien, dari draf sampai lunas."
      plans={[
        "Buat faktur dengan daftar item, pajak, dan diskon",
        "Status draf, terkirim, lunas, atau lewat jatuh tempo",
        "Unduh faktur sebagai PDF untuk dikirim ke klien",
        "Saat lunas, pemasukannya tercatat otomatis di Keuangan",
      ]}
    />
  );
}
