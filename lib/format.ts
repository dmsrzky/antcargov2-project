/** Format & label yang dipakai di server dan client. Tidak boleh import Prisma. */

export function rupiah(n: number | null | undefined): string {
  return "Rp " + new Intl.NumberFormat("id-ID").format(Math.round(n ?? 0));
}

export function angka(n: number | null | undefined, digits = 0): string {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: digits }).format(n ?? 0);
}

export function tanggal(d: Date | string | null | undefined): string {
  if (!d) return "-";
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(d));
}

export function tanggalJam(d: Date | string | null | undefined): string {
  if (!d) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
  }).format(new Date(d));
}

/** "2026-12-18" untuk <input type="date"> dan filter */
export function isoDate(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);
}

export const METODE_BAYAR = {
  CASH: "Cash",
  TUNAI_TRANSFER: "Tunai / Transfer",
  KREDIT: "Kredit",
  COD: "COD",
} as const;

export const AWB_STATUS = {
  ENTRY: "Entry",
  MANIFEST: "Dimanifest",
  BERANGKAT: "Dalam perjalanan",
  TIBA: "Tiba di tujuan",
  TERKIRIM: "Terkirim",
  BATAL: "Batal",
} as const;

export const MANIFEST_STATUS = {
  DISIAPKAN: "Disiapkan",
  BERANGKAT: "Berangkat",
  TIBA: "Tiba",
} as const;

export const PAYMENT_STATUS = { AKTIF: "Aktif", BATAL: "Batal" } as const;
