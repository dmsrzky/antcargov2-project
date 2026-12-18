import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { dayRange } from "@/lib/awb-query";
import { METODE_BAYAR, rupiah, tanggal, tanggalJam } from "@/lib/format";
import Card from "@/components/ui/Card";
import SearchBar from "@/components/ui/SearchBar";
import Pagination, { parsePage } from "@/components/ui/Pagination";
import EmptyState from "@/components/ui/EmptyState";
import { inputCls, selectCls } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import type { MetodeBayar, PaymentStatus, Prisma } from "@/lib/generated/prisma/client";

const PAGE_SIZE = 25;

/** Tabel payment dipakai "List Payment" (AKTIF) dan "List Batal Payment" (BATAL) */
export default async function PaymentTable({ status, basePath, sp }: { status: PaymentStatus; basePath: string; sp: Record<string, string | undefined> }) {
  const q = sp.q?.trim() ?? "";
  const page = parsePage(sp.page);
  const metode = sp.metode && sp.metode in METODE_BAYAR ? (sp.metode as MetodeBayar) : undefined;
  const range = dayRange(sp.dari, sp.sampai);
  const where: Prisma.PaymentWhereInput = {
    status,
    ...(metode ? { metode } : {}),
    ...(range ? { tanggal: range } : {}),
    ...(q ? { OR: [{ noPayment: { contains: q, mode: "insensitive" } }, { customer: { nama: { contains: q, mode: "insensitive" } } }, { items: { some: { awb: { noAwb: { contains: q } } } } }, { noReferensi: { contains: q } }] } : {}),
  };
  const [total, sum, rows] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.aggregate({ where, _sum: { jumlah: true } }),
    prisma.payment.findMany({
      where, orderBy: [{ tanggal: "desc" }, { id: "desc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      include: { customer: true, createdBy: true, batalBy: true, _count: { select: { items: true } } },
    }),
  ]);
  const batal = status === "BATAL";
  return (
    <Card className="overflow-hidden">
      <SearchBar q={q} placeholder="No. payment, customer, no. AWB, no. referensi…">
        <select name="metode" defaultValue={metode ?? ""} className={cn(selectCls, "w-auto")}>
          <option value="">Semua metode</option>
          {Object.entries(METODE_BAYAR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input type="date" name="dari" defaultValue={sp.dari} aria-label="Dari tanggal" className={cn(inputCls, "w-auto")} />
        <input type="date" name="sampai" defaultValue={sp.sampai} aria-label="Sampai tanggal" className={cn(inputCls, "w-auto")} />
      </SearchBar>
      <div className="flex items-center justify-between border-b border-line bg-surface-2 px-5 py-3 text-[13px]">
        <span className="text-ink-3">{total.toLocaleString("id-ID")} transaksi</span>
        <span>Total: <b className="num">{rupiah(sum._sum.jumlah ?? 0)}</b></span>
      </div>
      {rows.length === 0 ? (
        <EmptyState title={batal ? "Tidak ada pembayaran yang dibatalkan" : "Belum ada pembayaran"} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[13.5px]">
            <thead>
              <tr className="border-b border-line text-left text-[11.5px] font-bold uppercase tracking-wide text-ink-3">
                <th className="px-5 py-3">No. Payment</th><th className="px-3 py-3">Tanggal</th><th className="px-3 py-3">Customer</th>
                <th className="px-3 py-3">Metode</th><th className="px-3 py-3 text-right">AWB</th><th className="px-3 py-3 text-right">Jumlah</th>
                <th className="px-5 py-3">{batal ? "Dibatalkan" : "Kasir"}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-line last:border-0 hover:bg-ant-soft/40">
                  <td className="px-5 py-3"><Link href={`/pembayaran/${p.id}`} className="awb-no text-[13px] hover:underline">{p.noPayment}</Link></td>
                  <td className="whitespace-nowrap px-3 py-3 text-ink-2">{tanggal(p.tanggal)}</td>
                  <td className="max-w-[240px] truncate px-3 py-3 font-medium">{p.customer?.nama ?? "Pelanggan umum"}</td>
                  <td className="px-3 py-3">{METODE_BAYAR[p.metode]}{p.bankNama ? <span className="block text-[12px] text-ink-3">{p.bankNama}</span> : null}</td>
                  <td className="num px-3 py-3 text-right">{p._count.items}</td>
                  <td className={cn("num whitespace-nowrap px-3 py-3 text-right font-semibold", batal && "text-ink-3 line-through")}>{rupiah(p.jumlah)}</td>
                  <td className="px-5 py-3 text-[12.5px]">
                    {batal ? <><span className="font-medium">{p.batalBy?.nama}</span><span className="block text-ink-3">{tanggalJam(p.batalAt)}</span></> : p.createdBy.nama}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath={basePath} params={{ q, metode, dari: sp.dari, sampai: sp.sampai }} />
    </Card>
  );
}
