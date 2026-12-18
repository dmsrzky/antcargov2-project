import { FileSpreadsheet } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { laporanRows, laporanWhere, parseLaporanFilter } from "@/lib/laporan";
import { METODE_BAYAR, angka, rupiah, tanggal } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import Pagination, { parsePage } from "@/components/ui/Pagination";
import EmptyState from "@/components/ui/EmptyState";
import StatusBadge from "@/components/ui/StatusBadge";
import AwbChip from "@/components/ui/AwbChip";
import LaporanFilter from "@/components/forms/LaporanFilter";
import { btn } from "@/components/ui/button";
import type { MetodeBayar } from "@/lib/generated/prisma/client";

export const metadata = { title: "Detail Transaksi" };
const PAGE_SIZE = 50;

export default async function DetailTransaksiPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const f = parseLaporanFilter(sp);
  const page = parsePage(sp.page);
  const where = laporanWhere(f);
  const [total, agg, perMetode, rows, customer] = await Promise.all([
    prisma.awb.count({ where }),
    prisma.awb.aggregate({ where, _sum: { koli: true, beratTagih: true, grandTotal: true } }),
    prisma.awb.groupBy({ by: ["metodeBayar"], where, _sum: { grandTotal: true } }),
    laporanRows(f, { skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    f.customerId ? prisma.customer.findUnique({ where: { id: f.customerId } }) : null,
  ]);
  const params = { dari: f.dari, sampai: f.sampai, customerId: f.customerId ? String(f.customerId) : undefined, batal: f.includeBatal ? "1" : undefined };
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
      <PageHeader
        eyebrow="Laporan cabang"
        title="Detail Transaksi"
        description="Semua resi dalam periode. Export Excel memakai format kolom yang sama dengan file dari sistem lama."
        actions={<a href={`/api/laporan/detail-transaksi?${qs}`} className={btn("primary")}><FileSpreadsheet size={16} /> Export Excel</a>}
      />
      <Card className="mb-5 overflow-hidden">
        <LaporanFilter dari={f.dari} sampai={f.sampai} customer={customer ? { id: customer.id, label: customer.nama } : { id: null, label: "" }} batal={f.includeBatal} />
        <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4 lg:grid-cols-7">
          {[
            ["Resi", angka(total)],
            ["Koli", angka(agg._sum.koli ?? 0)],
            ["Berat (kg)", angka(agg._sum.beratTagih ?? 0)],
            ...(Object.keys(METODE_BAYAR) as MetodeBayar[]).map((k) => [METODE_BAYAR[k], rupiah(perMetode.find((p) => p.metodeBayar === k)?._sum.grandTotal ?? 0)]),
          ].map(([k, v]) => (
            <div key={k} className="bg-surface px-4 py-3">
              <p className="text-[11.5px] font-semibold text-ink-3">{k}</p>
              <p className="num text-[15px] font-bold">{v}</p>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between bg-asphalt px-5 py-3 text-white">
          <span className="text-[12px] font-semibold uppercase tracking-wide text-white/60">Grand total periode</span>
          <span className="num font-display text-[20px] font-bold text-ant">{rupiah(agg._sum.grandTotal ?? 0)}</span>
        </div>
      </Card>
      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState title="Tidak ada transaksi di periode ini" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-[13px]">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-left text-[11.5px] font-bold uppercase tracking-wide text-ink-3">
                  <th className="px-5 py-3">No. Resi</th><th className="px-3 py-3">Tanggal</th><th className="px-3 py-3">Pelanggan</th><th className="px-3 py-3">Rute</th>
                  <th className="px-3 py-3 text-right">Koli</th><th className="px-3 py-3 text-right">Kg</th><th className="px-3 py-3">Bayar</th>
                  <th className="px-3 py-3 text-right">Grand total</th><th className="px-3 py-3">Manifest</th><th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} className="border-b border-line last:border-0">
                    <td className="px-5 py-2.5"><AwbChip no={a.noAwb} href={`/transaksi/awb/${a.id}`} /></td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-ink-2">{tanggal(a.tanggal)}</td>
                    <td className="max-w-[200px] truncate px-3 py-2.5 font-medium">{a.customer?.nama ?? a.pengirimNama}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{a.asal.nama} → {a.tujuan.nama}</td>
                    <td className="num px-3 py-2.5 text-right">{a.koli}</td>
                    <td className="num px-3 py-2.5 text-right">{angka(a.beratTagih)}</td>
                    <td className="px-3 py-2.5">{METODE_BAYAR[a.metodeBayar]}</td>
                    <td className="num px-3 py-2.5 text-right font-semibold">{rupiah(a.grandTotal)}</td>
                    <td className="awb-no px-3 py-2.5 text-[12px] text-ink-2">{a.manifest?.noManifest ?? "-"}</td>
                    <td className="px-5 py-2.5"><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/laporan/detail-transaksi" params={params} />
      </Card>
    </>
  );
}
