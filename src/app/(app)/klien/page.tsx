import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Klien | Everwyn" };

export default function Page() {
  return (
    <ComingSoon
      title="Klien"
      summary="Daftar klien beserta kontak dan proyek yang dikerjakan untuk mereka."
      plans={[
        "Simpan nama, perusahaan, email, dan nomor telepon klien",
        "Hubungkan klien dengan proyek di halaman Proyek",
        "Riwayat faktur dan pembayaran setiap klien",
      ]}
    />
  );
}
