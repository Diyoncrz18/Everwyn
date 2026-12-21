import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/logo";

export const metadata: Metadata = {
  title: "Kebijakan privasi | Everwyn",
  description: "Data apa yang disimpan Everwyn dan untuk apa dipakai.",
};

const SECTIONS = [
  {
    title: "Data yang disimpan",
    items: [
      "Akun: email, nama, cara masuk, waktu pendaftaran, dan waktu terakhir masuk. Password disimpan dalam bentuk acak yang tidak bisa dibaca lagi. Selama Anda masuk, alamat IP dan jenis browser Anda ikut tersimpan.",
      "Isi yang Anda masukkan: transaksi, anggaran, tagihan, utang piutang, meeting, proyek, klien beserta kontaknya, faktur, catatan, aset, dan kategorinya.",
      "Pengaturan AI, kalau Anda mengisinya: alamat server, nama model, dan kunci API. Kunci API disimpan terenkripsi.",
    ],
  },
  {
    title: "Login dengan Google",
    items: [
      "Kalau Anda masuk dengan Google, Everwyn menerima nama, alamat email, alamat foto profil, dan ID akun Google Anda.",
      "Data itu hanya dipakai untuk membuat akun, mengenali Anda saat masuk, dan menampilkan nama Anda.",
      "Everwyn tidak meminta akses ke Gmail, Google Drive, Google Kalender, atau data Google lainnya.",
    ],
  },
  {
    title: "Siapa yang menerima data",
    items: [
      "Supabase menyimpan database dan akun. Server tempat situs ini berjalan memproses data saat Anda memakainya.",
      "Kalau Anda memakai halaman AI, pertanyaan Anda dan data yang dibaca untuk menjawabnya dikirim ke server AI yang Anda atur sendiri di Pengaturan. Server itu punya kebijakan privasinya sendiri.",
      "Untuk catatan yang berisi tautan, server Everwyn membuka alamat itu untuk mengambil judul, deskripsi, dan gambarnya. Gambar itu dimuat browser Anda langsung dari situs asalnya.",
      "Data Anda tidak dijual dan tidak dipakai untuk iklan. Pengguna lain tidak bisa melihatnya. Pengelola situs ini bisa melihat daftar akun (nama, email, cara masuk, waktu mendaftar, dan waktu terakhir masuk), memblokir atau menghapus akun, dan punya akses ke databasenya.",
    ],
  },
  {
    title: "Cookie",
    items: [
      "Everwyn memakai cookie agar Anda tetap masuk, serta menyimpan pilihan tampilan seperti mode gelap di browser Anda. Tidak ada cookie iklan atau pelacak.",
    ],
  },
  {
    title: "Menghapus data",
    items: [
      "Transaksi, anggaran, tagihan, utang piutang, meeting, proyek, klien, faktur, catatan, aset, dan pengaturan AI bisa Anda hapus sendiri kapan saja di Everwyn.",
      "Akses Everwyn ke akun Google bisa Anda cabut di pengaturan akun Google.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-prose px-6 py-12 text-base">
      <Link
        href="/"
        className="inline-flex items-center gap-3 rounded-sm text-lg font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Logo />
        Everwyn
      </Link>
      <h1 className="mt-10 text-3xl font-semibold tracking-tight">
        Kebijakan privasi
      </h1>
      <p className="mt-2 text-muted-foreground">
        Berlaku sejak 17 Desember 2026.
      </p>
      {SECTIONS.map(({ title, items }) => (
        <section key={title} className="mt-8">
          <h2 className="text-xl font-semibold">{title}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Menghubungi pengelola</h2>
        <p className="mt-3">
          Untuk menghapus akun beserta seluruh datanya, atau bertanya tentang
          kebijakan ini, hubungi pengelola lewat{" "}
          <a
            href="https://github.com/Diyoncrz18/Everwyn/issues"
            target="_blank"
            rel="noreferrer"
            className="rounded-sm underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            GitHub Issues
          </a>
          . Halaman itu terbuka untuk umum, jadi jangan menulis data pribadi di
          sana.
        </p>
      </section>
    </main>
  );
}
