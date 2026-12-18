import "server-only";
import type { Prisma } from "@/lib/generated/prisma/client";

type Tx = Prisma.TransactionClient;

function ymd(d: Date) {
  // Pakai waktu Indonesia (WITA/WIB beda 1 jam, tapi untuk nomor urut harian
  // cukup pakai Asia/Jakarta supaya pergantian hari tidak jatuh jam 7 pagi UTC).
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get("year")}${get("month")}${get("day")}`;
}

/**
 * Ambil nomor urut berikutnya secara ATOMIK. `upsert` + `increment` dijalankan
 * database dalam satu statement, jadi dua kasir yang klik simpan di detik yang
 * sama tetap dapat nomor berbeda.
 */
async function nextValue(tx: Tx, key: string): Promise<number> {
  const row = await tx.counter.upsert({
    where: { key },
    create: { key, value: 1 },
    update: { value: { increment: 1 } },
  });
  return row.value;
}

/** AWB: YYYYMMDD + 4 digit urut per hari. Contoh 202612180007 */
export async function nextAwbNo(tx: Tx, date = new Date()) {
  const day = ymd(date);
  const n = await nextValue(tx, `AWB-${day}`);
  return `${day}${String(n).padStart(4, "0")}`;
}

/** Manifest: MNF-YYYYMMDD-001 */
export async function nextManifestNo(tx: Tx, date = new Date()) {
  const day = ymd(date);
  const n = await nextValue(tx, `MNF-${day}`);
  return `MNF-${day}-${String(n).padStart(3, "0")}`;
}

/** Payment: PAY-YYYYMMDD-001 */
export async function nextPaymentNo(tx: Tx, date = new Date()) {
  const day = ymd(date);
  const n = await nextValue(tx, `PAY-${day}`);
  return `PAY-${day}-${String(n).padStart(3, "0")}`;
}
