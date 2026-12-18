# ANT Cargo — Sistem Operasional (v2)

Sistem internal ekspedisi ANT Cargo: input resi (AWB), manifest, pembayaran,
laporan, dan master data. Menggantikan sistem lama; struktur menu sengaja
dibuat sama supaya staf tidak perlu belajar ulang.

> Status: **kerangka Fase 1, data masih dummy.** Alur inti sudah jalan pakai
> database. Menu berlabel "Segera" belum dibangun.

## Yang sudah jalan

| Area | Isi |
|---|---|
| Login | Username + password (hash bcrypt), sesi bertanda tangan, logout otomatis setelah 60 menit tidak aktif, peran Admin/Operator |
| On Site (AWB) | Buat/ubah/batal resi, nomor otomatis `YYYYMMDD0001` atau nomor resi fisik, tarif otomatis dari tarif customer, berat volume dari dimensi, cetak resi + barcode |
| Manifest | Pilih rute → centang AWB → berangkatkan → tandai tiba. Status semua AWB ikut berubah. Cetak manifest |
| Terkirim | Tandai AWB diterima (nama penerima) setelah manifest tiba |
| Payment | Satu pembayaran bisa melunasi banyak AWB. Batal payment (admin) tidak menghapus data — pindah ke List Batal Payment |
| Dashboard | Posisi barang per tahap, transaksi hari ini, piutang per customer, grafik 6 bulan, total per metode bayar |
| Laporan | Detail Transaksi + export Excel format 83 kolom sistem lama |
| Master data | Wilayah (group area → kode pos), marketing/driver/courier, moda, layanan, DOC/PAC, billing type, kendaraan, customer + tarif, consignee |
| User Management | Admin tambah/ubah/nonaktifkan pengguna, reset password |

## Alur status AWB

```
ENTRY ──(masuk manifest)──▶ MANIFEST ──(manifest berangkat)──▶ BERANGKAT
  │                                                               │
  └─(batal, hanya kalau Entry & belum dibayar)─▶ BATAL             ▼
                                         TERKIRIM ◀──(diterima)── TIBA
```

Pembayaran terpisah dari status perjalanan: AWB bisa lunas kapan saja.

## Stack & alasannya

- **Next.js 16 (App Router)** — halaman dirender di server; data diambil per
  halaman (paginasi 25–50 baris), bukan semua tabel ditarik ke browser.
- **Server Actions** untuk semua simpan/ubah. Tiap action memanggil
  `requireUser()` / `requireAdmin()` dan hanya menyimpan field yang
  didefinisikan — tidak ada API generik yang menerima data apa pun.
- **Prisma 7 + PostgreSQL (Supabase)** — Prisma 7 tidak butuh query engine
  biner (pakai driver `pg`), jadi build di Vercel lebih ringan.
- **Tailwind CSS v4** — warna dan font ada di `app/globals.css`.

## Peta kode

```
app/(app)/            halaman setelah login (pakai sidebar)
app/(print)/cetak/    halaman cetak resi & manifest (tanpa sidebar)
app/login/            halaman + action login
app/api/laporan/      export Excel
proxy.ts              cek cepat sesi di depan semua halaman
lib/auth.ts           requireUser / requireAdmin (cek DB, user aktif)
lib/session.ts        tanda tangan sesi (JWT), durasi idle
lib/numbering.ts      penomoran AWB / manifest / payment (atomik)
lib/pricing.ts        RUMUS BIAYA — satu-satunya tempat
lib/actions/          server actions per modul
lib/master/registry.ts  definisi SEMUA master data (form, tabel, pencarian)
lib/nav.ts            struktur menu sidebar
prisma/schema.prisma  skema database
prisma/seed.ts        data dummy
```

### Menambah master data baru
1. Tambah model di `prisma/schema.prisma`, jalankan `npx prisma db push`.
2. Tambah satu entri di `lib/master/registry.ts` (field, kolom tabel, pencarian).
3. Tambah satu baris menu di `lib/nav.ts` → `/master/<key>`.

List, form tambah/ubah, pencarian, dan dropdown relasi otomatis jadi.

### Menambah menu "Segera" jadi halaman beneran
Buat halaman di `app/(app)/...`, lalu ganti `soon(...)` di `lib/nav.ts`
dengan `{ label, href }`.

## Yang WAJIB dicek sebelum migrasi data asli

1. **Rumus biaya** di `lib/pricing.ts` — pembulatan berat (sekarang dibulatkan
   ke atas per 1 kg), diskon dihitung dari biaya kirim saja, PPN dari subtotal.
   Cocokkan dengan beberapa resi asli dari sistem lama.
2. **Format nomor resi** — sistem lama pakai resi fisik 7 digit (stok resi
   cabang). Sekarang bisa dua-duanya: otomatis atau "Pakai nomor resi fisik".
3. **Alur manifest & payment** — dibuat dengan alur ekspedisi umum. Bandingkan
   dengan layar sistem lama (screenshot) sebelum data dipindah.
4. Kolom export Excel yang masih kosong: Vendor, DRS, kapal/pelayaran,
   invoice, PO — menunggu modul terkait.

## Jalankan di komputer sendiri

```bash
npm install
cp .env.example .env      # lalu isi DATABASE_URL, DIRECT_URL, SESSION_SECRET
npx prisma db push        # bikin tabel
npm run db:seed           # isi data dummy (MENGHAPUS data lama!)
npm run dev
```

Buka http://localhost:3000. Deploy: lihat `DEPLOY.md`.
