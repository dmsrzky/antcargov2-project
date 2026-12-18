import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";

/** Include standar untuk menampilkan AWB + status bayar */
export const awbListInclude = {
  asal: true,
  tujuan: true,
  paymentItems: { where: { payment: { status: "AKTIF" } }, select: { jumlah: true } },
} satisfies Prisma.AwbInclude;

export function terbayar(a: { paymentItems: { jumlah: number }[] }) {
  return a.paymentItems.reduce((s, i) => s + i.jumlah, 0);
}

export function isLunas(a: { grandTotal: number; paymentItems: { jumlah: number }[] }) {
  return terbayar(a) >= a.grandTotal;
}

/** Batas tanggal dari string YYYY-MM-DD (zona Asia/Jakarta) */
export function dayRange(dari?: string, sampai?: string) {
  const ok = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const d = ok(dari), s = ok(sampai);
  const range: { gte?: Date; lt?: Date } = {};
  if (d) range.gte = new Date(`${d}T00:00:00+07:00`);
  if (s) range.lt = new Date(new Date(`${s}T00:00:00+07:00`).getTime() + 86400000);
  return d || s ? range : undefined;
}

export { prisma };
