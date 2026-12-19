# Deploy ANT Cargo v2 (GitHub + Vercel + Supabase)

Semua langkah dijalankan dari komputer kamu. Urut, jangan diloncat.

> **Ini versi baru (v2) dan skemanya beda total dari versi lama.** Pakai
> **project Supabase BARU** dan **project Vercel baru / repo baru**, supaya
> versi lama tetap utuh sampai v2 dinyatakan siap.

## 0. Siapkan
- Node.js 20 LTS atau lebih baru (`node -v`)
- Akun GitHub, Supabase, Vercel

## 1. Database Supabase
1. Supabase → **New project** (region Singapore). Simpan password database.
2. Tombol **Connect** → tab **ORM** → **Prisma**. Ambil dua string:
   - `DATABASE_URL` (pooler, port **6543**, ada `?pgbouncer=true`)
   - `DIRECT_URL` (port **5432**)
   Ganti `[YOUR-PASSWORD]` di keduanya.
3. **Matikan Data API** supaya tabel tidak bisa diakses lewat REST Supabase:
   Project Settings → **Data API** → nonaktifkan. (Aplikasi ini tidak memakai
   Data API sama sekali — semua lewat Prisma di server.)
   Kalau opsi itu tidak ada, jalankan SQL ini di **SQL Editor** setelah
   langkah 2 (tabel sudah dibuat):
   ```sql
   DO $$ DECLARE t text; BEGIN
     FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
       EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
     END LOOP;
   END $$;
   ```
   (Prisma konek sebagai owner tabel, jadi aplikasi tetap jalan.)

## 2. Isi .env & buat tabel
```bash
cd antcargo-v2
npm install
cp .env.example .env
```
Isi `.env`:
- `DATABASE_URL`, `DIRECT_URL` dari langkah 1
- `SESSION_SECRET` — buat dengan:
  `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`
- `SEED_ADMIN_PASSWORD` — password admin awal (minimal 8 karakter)

Lalu:
```bash
npx prisma db push      # bikin semua tabel
npm run db:seed         # data dummy + akun admin/jenni/rudi
npm run dev             # coba di http://localhost:3000
```

## 3. GitHub
Repo baru **Private**, misal `antcargo-v2`:
```bash
git init
git add .
git commit -m "ANT Cargo v2"
git branch -M main
git remote add origin https://github.com/<username>/antcargo-v2.git
git push -u origin main
```
`.env` tidak ikut ter-push (sudah di `.gitignore`). Jangan pernah commit `.env`.

## 4. Vercel
1. **Add New → Project** → pilih repo `antcargo-v2`.
2. **Environment Variables** (sebelum Deploy):
   - `DATABASE_URL` — pooled 6543
   - `DIRECT_URL` — direct 5432
   - `SESSION_SECRET` — string acak yang **berbeda** dari yang di laptop
3. **Deploy**. Build menjalankan `prisma generate && next build`.
4. Login pakai akun dari seed, lalu **segera ganti password** di menu
   akun (ikon kunci di pojok kiri bawah).

## 5. Update berikutnya
```bash
git add . && git commit -m "update ..." && git push
```
Vercel otomatis deploy ulang. Kalau ada perubahan di `prisma/schema.prisma`,
jalankan `npx prisma db push` dari laptop (pakai `.env` yang mengarah ke DB
produksi) **sebelum** push kode.

## Catatan penting
- **Region server = Singapore.** `vercel.json` mengunci fungsi Vercel di `sin1`,
  dekat dengan database Supabase (Singapore). Tanpa ini Vercel memakai
  Washington (iad1) dan setiap query harus menyeberang ke Singapura bolak-balik
  — pindah menu jadi terasa 1–3 detik. Kalau suatu saat pindah region
  Supabase, ubah `vercel.json` juga.
- **Seed menghapus semua data.** Ada pengaman (menolak kalau AWB > 500 baris),
  tapi tetap: jangan jalankan seed setelah data asli masuk.
- **Supabase gratis di-pause setelah 1 minggu tanpa aktivitas.** Untuk dipakai
  harian kantor, upgrade ke Supabase Pro (backup harian otomatis) sebelum
  data asli dimigrasi.
- Rem login (8 kali salah per 10 menit) disimpan di memori server. Di Vercel
  memori ini bisa ter-reset — cukup untuk app internal, bukan pengaman utama.
