/**
 * Rumus biaya AWB — SATU-SATUNYA tempat rumus ini ditulis. Dipakai form (live
 * preview di browser) DAN server (hitung ulang saat simpan, supaya angka dari
 * browser tidak dipercaya mentah-mentah).
 *
 * ⚠️ Rumus ini versi umum ekspedisi. WAJIB dicocokkan dengan cara sistem lama
 * menghitung sebelum migrasi data asli:
 *   beratVolume = Σ(P×L×T per koli) / pembagi moda
 *   beratTagih  = max(beratAktual, beratVolume, minKg tarif), dibulatkan ke atas per 1 kg
 *                 (sebagian ekspedisi pakai toleransi, mis. 1,3 kg -> 1 kg; cek sistem lama)
 *   biayaKirim  = beratTagih × hargaPerKg
 *   diskon      = biayaKirim × diskon%
 *   subtotal    = biayaKirim − diskon + handling + packing + asuransi + lain
 *   ppn         = subtotal × ppn%
 *   grandTotal  = subtotal + ppn
 */
export type Dimensi = { p: number; l: number; t: number };

export type PricingInput = {
  beratAktual: number;
  dimensi: Dimensi[];
  pembagi: number;
  minKg: number;
  hargaPerKg: number;
  biayaHandling: number;
  biayaPacking: number;
  biayaAsuransi: number;
  biayaLain: number;
  diskonPersen: number;
  ppnPersen: number;
  /** Kalau diisi, biaya kirim pakai angka manual ini (override tarif) */
  biayaKirimManual?: number | null;
};

export type PricingResult = {
  beratVolume: number;
  beratTagih: number;
  biayaKirim: number;
  diskon: number;
  subtotal: number;
  ppn: number;
  grandTotal: number;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function hitungBiaya(i: PricingInput): PricingResult {
  const pembagi = i.pembagi > 0 ? i.pembagi : 4000;
  const volume = i.dimensi.reduce((s, d) => s + (d.p || 0) * (d.l || 0) * (d.t || 0), 0) / pembagi;
  const beratVolume = r2(volume);
  const dasar = Math.max(i.beratAktual || 0, beratVolume, i.minKg || 0);
  const beratTagih = dasar > 0 ? Math.ceil(dasar) : 0;
  const biayaKirim =
    i.biayaKirimManual != null ? Math.round(i.biayaKirimManual) : Math.round(beratTagih * (i.hargaPerKg || 0));
  const diskon = Math.round((biayaKirim * (i.diskonPersen || 0)) / 100);
  const subtotal =
    biayaKirim - diskon + (i.biayaHandling || 0) + (i.biayaPacking || 0) + (i.biayaAsuransi || 0) + (i.biayaLain || 0);
  const ppn = Math.round((subtotal * (i.ppnPersen || 0)) / 100);
  return { beratVolume, beratTagih, biayaKirim, diskon, subtotal, ppn, grandTotal: subtotal + ppn };
}
