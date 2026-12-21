<div align="center">

<img src="src/app/icon.svg" alt="" width="88">

# Everwyn

**Keuangan, jadwal meeting, dan proyek pribadi Anda di satu tempat.**

Open source, bisa dijalankan sendiri, dan data sepenuhnya milik Anda.

[![Lisensi MIT](https://img.shields.io/badge/lisensi-MIT-171717)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-171717?logo=nextdotjs)](https://nextjs.org)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ecf8e?logo=supabase&logoColor=white)](https://supabase.com)
[![Kontribusi diterima](https://img.shields.io/badge/kontribusi-diterima-0d9488)](#berkontribusi)

[Fitur](#fitur) · [Memulai](#memulai) · [Rencana](#rencana) · [Berkontribusi](#berkontribusi) · [Laporkan bug](https://github.com/Diyoncrz18/Everwyn/issues)

<img src="docs/screenshots/dashboard.png" alt="Dasbor Everwyn dengan arus kas, pengeluaran per kategori, meeting mendatang, dan proyek" width="900">

</div>

> [!NOTE]
> Everwyn masih tahap awal. Fitur dan struktur database bisa berubah.

## Fitur

- **Dasbor:** arus kas, pengeluaran per kategori, meeting mendatang, dan proyek dalam satu layar.
- **Keuangan:** catat pemasukan dan pengeluaran, bandingkan dengan bulan lalu, lihat tren 6 sampai 12 bulan, dan telusuri per kategori.
- **Anggaran:** pasang batas belanja per kategori yang berlaku setiap bulan, lalu lihat yang sudah terpakai dari pengeluaran di Keuangan, sisanya, dan kategori yang hampir habis atau sudah lewat.
- **Tagihan:** catat tagihan rutin dan langganan yang berulang bulanan atau tahunan, lihat yang terlambat dan yang jatuh tempo dalam seminggu, lalu tandai lunas. Pembayarannya langsung tercatat sebagai pengeluaran di Keuangan, dan tanggal jatuh temponya tampil di Jadwal.
- **Utang piutang:** catat uang yang Anda pinjam dan yang Anda pinjamkan, lengkap dengan nama orangnya, jatuh tempo, dan cicilannya sampai lunas. Ringkasannya menunjukkan utang yang belum dibayar dan piutang yang belum diterima, dan jatuh temponya tampil di Jadwal. Utang piutang tidak dicatat di Keuangan, karena meminjam dan mengembalikan uang bukan pemasukan atau pengeluaran.
- **Jadwal:** kalender dengan tampilan bulan, minggu, hari, dan agenda, plus kategori berwarna.
- **Proyek:** status, tanggal mulai dan selesai, penanda terlambat, dan tautan repositori GitHub. Halaman detailnya mengumpulkan transaksi dan meeting tiap proyek, lengkap dengan selisih pemasukan dan pengeluarannya.
- **Klien:** simpan nama, perusahaan, email, nomor telepon, dan catatan setiap klien, lalu pilih kliennya di formulir proyek. Daftar klien menunjukkan jumlah proyek dan pemasukan dari proyek-proyeknya, dan halaman detailnya mengumpulkan proyek dan transaksi klien itu. Menghapus klien tidak menghapus proyeknya.
- **Faktur:** buat faktur untuk klien dengan item, diskon, dan pajak, lalu tandai terkirim dan lunas. Faktur yang lewat jatuh tempo diberi tanda, faktur yang lunas langsung tercatat sebagai pemasukan di Keuangan, dan setiap faktur bisa dicetak atau disimpan sebagai PDF. Klien yang masih punya faktur tidak bisa dihapus.
- **Catatan:** kumpulkan ide dalam kotak per topik. Isinya teks atau tautan, dengan tag, warna, sematan, arsip, dan pencarian dari semua kotak.
- **Aset:** catat barang dan investasi milik Anda, seperti laptop, motor, rumah, emas, atau saham, lalu lihat total nilainya dibanding harga beli. Aset yang dijual atau hilang tetap tersimpan sebagai riwayat, dan garansi yang hampir habis diberi tanda.
- **Login:** dengan email dan password, atau dengan Google kalau diaktifkan.
- **Profil:** ganti nama dan password dari menu akun di kanan atas.
- **Pengguna:** satu super admin bisa melihat semua akun, lalu memblokir, membuka blokir, atau menghapusnya. Isi akun orang lain tidak ditampilkan.
- **AI:** tanya jawab lewat [9router](https://github.com/decolua/9router) atau API lain yang kompatibel dengan OpenAI. Alamat, kunci, dan modelnya diatur di halaman Pengaturan. Untuk menjawab, AI bisa membaca keuangan, anggaran, tagihan, utang piutang, jadwal, proyek, klien, faktur, catatan, dan aset Anda, lalu menampilkannya sebagai kartu. AI juga bisa menyiapkan transaksi, meeting, dan catatan baru, misalnya dari "catat makan siang 50 ribu" atau "rapat tim besok jam 2 siang", dan semuanya baru tersimpan setelah Anda menekan Simpan. Selain itu AI tidak bisa mengubah data. Data yang dibaca dan nama kategori keuangan Anda dikirim ke server AI yang Anda atur. Percakapan tidak disimpan.
- **Nyaman dipakai:** mode terang dan gelap, serta tampilan yang menyesuaikan ponsel.
- **Data terpisah per pengguna:** dijaga Row Level Security di database dan diuji otomatis.

| Keuangan | Jadwal | Proyek |
| --- | --- | --- |
| ![Halaman Keuangan](docs/screenshots/keuangan.png) | ![Halaman Jadwal](docs/screenshots/jadwal.png) | ![Halaman Proyek](docs/screenshots/proyek.png) |

Semua angka dan nama di gambar adalah data contoh.

## Teknologi

| Bagian | Dipakai |
| --- | --- |
| Aplikasi | [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript |
| Tampilan | [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com), [Recharts](https://recharts.org) |
| AI | [AI SDK](https://ai-sdk.dev) |
| Database dan login | [Supabase](https://supabase.com) (Postgres, Auth, Row Level Security) |

## Memulai

### Yang dibutuhkan

- Node.js 22 atau lebih baru
- Docker atau Podman untuk Supabase lokal, **atau** sebuah proyek Supabase cloud

### 1. Pasang

```bash
git clone https://github.com/Diyoncrz18/Everwyn.git
cd Everwyn
npm install
cp .env.example .env.local
```

### 2. Siapkan database

**Supabase lokal**

```bash
npx supabase start
npx supabase status
```

Salin *Publishable key* ke `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` di `.env.local`.

<details>
<summary>Memakai Podman di Windows</summary>

Jalankan ini di PowerShell sebelum perintah `supabase`:

```powershell
$env:DOCKER_HOST = "npipe:////./pipe/podman-machine-default"
```

</details>

<details>
<summary>Memakai Supabase cloud</summary>

Isi `.env.local` dengan URL dan Publishable key proyek Anda, hapus kedua baris `DEV_LOGIN_`, lalu kirim struktur tabelnya:

```bash
npx supabase login
npx supabase link
npx supabase db push --remote
```

</details>

<details>
<summary>Menunjuk super admin (opsional)</summary>

Super admin mengelola akun lain di halaman **Pengguna**, yang muncul di menu akunnya. Hanya ada satu, dan hanya bisa ditunjuk lewat **SQL Editor** di dashboard Supabase. Daftarkan dulu akunnya di Everwyn, lalu jalankan:

```sql
insert into private.super_admin (user_id)
select id from auth.users where email = 'email-anda@contoh.com'
returning user_id;
```

Hasilnya harus satu baris. Kalau kosong, emailnya tidak cocok. Untuk menggantinya dengan akun lain:

```sql
update private.super_admin
set user_id = (select id from auth.users where email = 'email-baru@contoh.com');
```

Di Supabase lokal, akun demo sudah menjadi super admin.

</details>

<details>
<summary>Mengaktifkan login Google (opsional)</summary>

1. Di [Google Auth Platform](https://console.cloud.google.com/auth), buat client **Web application**. Isi *Authorized redirect URIs* dengan Callback URL dari **Authentication > Sign In / Providers > Google** di dashboard Supabase.
2. Masukkan Client ID dan Client Secret di halaman Supabase yang sama, lalu aktifkan.
3. Di **Authentication > URL Configuration**, tambahkan `https://alamat-anda/auth/callback` ke *Redirect URLs*.

Untuk menerbitkan aplikasinya, Google meminta alamat kebijakan privasi. Everwyn punya halamannya di `/privasi`. Kalau situs Anda dipakai orang lain, sesuaikan isi dan kontaknya di `src/app/privasi/page.tsx`.

</details>

### 3. Jalankan

```bash
npm run dev
```

Buka http://localhost:3000.

Supabase lokal sudah berisi akun demo dengan data contoh, dan `npm run dev` langsung masuk ke akun itu. Untuk memakai halaman login, hapus `DEV_LOGIN_EMAIL` dan `DEV_LOGIN_PASSWORD` dari `.env.local`. Login otomatis ini tidak pernah aktif di build produksi.

## Konfigurasi

| Variabel | Fungsi |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Alamat Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key Supabase |
| `APP_TIME_ZONE` | Zona waktu untuk tanggal dan jam meeting, misalnya `Asia/Jakarta` |
| `AI_KEY_SECRET` | Mengunci kunci API yang disimpan di halaman Pengaturan. Harus sama di semua tempat yang memakai database yang sama |
| `AI_ALLOW_HTTP` | Isi `1` agar build produksi boleh memakai alamat AI `http` atau alamat di jaringan sendiri, misalnya 9router di komputer yang sama. Biarkan kosong di situs online |
| `DEV_LOGIN_EMAIL`, `DEV_LOGIN_PASSWORD` | Akun untuk login otomatis saat pengembangan, boleh dihapus |

## Pengembangan

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan aplikasi untuk pengembangan |
| `npm run build` lalu `npm start` | Membuat dan menjalankan versi produksi |
| `npm run lint` | Memeriksa kode |
| `npm test` | Menguji perhitungan tanggal, kalender, dan keuangan |
| `npm run db:test` | Menguji aturan akses data |
| `npm run db:types` | Memperbarui tipe TypeScript dari database |
| `npx supabase migration new <nama>` | Membuat perubahan tabel baru |
| `npx supabase migration up` | Menerapkannya ke database lokal |
| `npx supabase db reset` | **Menghapus** isi database lokal dan mengisi ulang data contoh |

```text
src/
  app/          Halaman dan server action
  components/   Komponen tampilan, komponen shadcn/ui ada di ui/
  lib/          Perhitungan, format, dan koneksi Supabase
supabase/
  migrations/   Struktur database
  tests/        Uji aturan akses data
  seed.sql      Akun demo dan data contoh
```

## Rencana

- [x] Dasbor
- [x] Keuangan
- [x] Anggaran
- [x] Tagihan
- [x] Utang piutang
- [x] Jadwal dan kategori meeting
- [x] Proyek, terhubung ke transaksi dan meeting
- [x] Klien, terhubung ke proyek
- [x] Faktur untuk klien, dari draf sampai lunas, bisa dicetak sebagai PDF
- [x] Catatan
- [x] Aset
- [x] Tanya jawab dengan AI, lewat 9router atau API sejenis
- [x] Tambah transaksi, meeting, dan catatan lewat AI
- [ ] Meeting berulang
- [ ] Pencarian dan ekspor transaksi

Punya ide lain? [Buka issue](https://github.com/Diyoncrz18/Everwyn/issues) dan ceritakan.

## Berkontribusi

Laporan bug, ide, dan pull request diterima.

1. Fork repositori ini dan buat branch baru.
2. Buat perubahan Anda. Perubahan tabel harus lewat migration baru, dan tabel baru wajib memakai Row Level Security.
3. Pastikan `npm run lint`, `npm test`, dan `npm run build` lolos. Jika mengubah database, jalankan juga `npm run db:test`.
4. Buka pull request dan jelaskan apa yang berubah serta alasannya.

Untuk perubahan besar, buka issue lebih dulu supaya arahnya bisa dibahas.

## Lisensi

Dirilis dengan [lisensi MIT](LICENSE).

Desainnya diadaptasi dari [shadcndashboard](https://github.com/shadcndashboard/shadcndashboard), lihat [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
