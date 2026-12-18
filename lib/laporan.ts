import "server-only";
import { prisma } from "@/lib/prisma";
import { dayRange } from "@/lib/awb-query";
import { isoDate } from "@/lib/format";
import type { Prisma } from "@/lib/generated/prisma/client";

export type LaporanFilter = { dari: string; sampai: string; customerId: number | null; includeBatal: boolean };

export function parseLaporanFilter(sp: Record<string, string | undefined>): LaporanFilter {
  const today = isoDate();
  const awalBulan = today.slice(0, 8) + "01";
  const ok = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const cid = parseInt(sp.customerId ?? "", 10);
  return { dari: ok(sp.dari) ?? awalBulan, sampai: ok(sp.sampai) ?? today, customerId: Number.isFinite(cid) ? cid : null, includeBatal: sp.batal === "1" };
}

export function laporanWhere(f: LaporanFilter): Prisma.AwbWhereInput {
  return {
    tanggal: dayRange(f.dari, f.sampai),
    ...(f.customerId ? { customerId: f.customerId } : {}),
    ...(f.includeBatal ? {} : { status: { not: "BATAL" } }),
  };
}

export const laporanInclude = {
  asal: { include: { provinsi: true } },
  tujuan: { include: { provinsi: true } },
  layanan: true,
  moda: true,
  jenisKiriman: true,
  customer: { include: { marketing: true } },
  consignee: { include: { kelurahan: { include: { kodePos: { take: 1 } } } } },
  manifest: { include: { vehicle: true, driver: true } },
  paymentItems: { where: { payment: { status: "AKTIF" } }, include: { payment: true } },
} satisfies Prisma.AwbInclude;

export async function laporanRows(f: LaporanFilter, opts?: { skip?: number; take?: number }) {
  return prisma.awb.findMany({ where: laporanWhere(f), include: laporanInclude, orderBy: [{ tanggal: "asc" }, { id: "asc" }], ...opts });
}
