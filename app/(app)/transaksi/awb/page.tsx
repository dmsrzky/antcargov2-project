import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { awbListInclude, dayRange, isLunas } from "@/lib/awb-query";
import { wilayahKab } from "@/lib/master/registry";
import { AWB_STATUS, METODE_BAYAR, angka, rupiah, tanggal } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import SearchBar from "@/components/ui/SearchBar";
import Pagination, { parsePage } from "@/components/ui/Pagination";
import EmptyState from "@/components/ui/EmptyState";
import StatusBadge from "@/components/ui/StatusBadge";
import AwbChip from "@/components/ui/AwbChip";
import { btn } from "@/components/ui/button";
import { inputCls, selectCls } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import type { Prisma, AwbStatus, MetodeBayar } from "@/lib/generated/prisma/client";

export const metadata = { title: "On Site (AWB)" };
const PAGE_SIZE = 25;

export default async function AwbListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; status?: string; metode?: string; dari?: string; sampai?: string }>;
}) {
  await requireUser();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = parsePage(sp.page);
  const status = sp.status && sp.status in AWB_STATUS ? (sp.status as AwbStatus) : undefined;
  const metode = sp.metode && sp.metode in METODE_BAYAR ? (sp.metode as MetodeBayar) : undefined;
  const range = dayRange(sp.dari, sp.sampai);

  const where: Prisma.AwbWhereInput = {
    ...(status ? { status } : {}),
    ...(metode ? { metodeBayar: metode } : {}),
    ...(range ? { tanggal: range } : {}),
    ...(q
      ? {
          OR: [
            { noAwb: { contains: q, mode: "insensitive" } },
            { noDo: { contains: q, mode: "insensitive" } },
            { pengirimNama: { contains: q, mode: "insensitive" } },
            { penerimaNama: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.awb.count({ where }),
    prisma.awb.findMany({ where, include: awbListInclude, orderBy: [{ tanggal: "desc" }, { id: "desc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Customer Service · Transaction"
        title="On Site (AWB)"
        description="Semua resi yang dibuat di counter. Klik nomor resi untuk detail, cetak, atau proses berikutnya."
        actions={<Link href="/transaksi/awb/baru" className={btn("primary")}><Plus size={16} /> AWB baru</Link>}
      />
      <Card className="overflow-hidden">
        <SearchBar q={q} placeholder="No. AWB, No. DO, pengirim, penerima…">
          <select name="status" defaultValue={status ?? ""} className={cn(selectCls, "w-auto")}>
            <option value="">Semua status</option>
            {Object.entries(AWB_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select name="metode" defaultValue={metode ?? ""} className={cn(selectCls, "w-auto")}>
            <option value="">Semua pembayaran</option>
            {Object.entries(METODE_BAYAR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input type="date" name="dari" defaultValue={sp.dari} aria-label="Dari tanggal" className={cn(inputCls, "w-auto")} />
          <input type="date" name="sampai" defaultValue={sp.sampai} aria-label="Sampai tanggal" className={cn(inputCls, "w-auto")} />
        </SearchBar>
        {rows.length === 0 ? (
          <EmptyState title={q || status || range ? "Tidak ada resi yang cocok" : "Belum ada resi"}>
            {q || status || range ? "Ubah filter atau kata kunci." : "Buat AWB pertama lewat tombol kuning di atas."}
          </EmptyState>
        ) : (
          <>
          {/* HP: kartu ringkas */}
          <ul className="divide-y divide-line md:hidden">
            {rows.map((a) => (
              <li key={a.id}>
                <Link href={`/transaksi/awb/${a.id}`} className="block px-4 py-3 active:bg-ant-soft/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="awb-no text-[13px]">{a.noAwb}</span>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="mt-1 text-[13.5px] font-semibold">{a.asal.nama} <span className="text-kraft">→</span> {a.tujuan.nama}</p>
                  <p className="truncate text-[12.5px] text-ink-3">{a.pengirimNama} → {a.penerimaNama}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[12.5px]">
                    <span className="text-ink-3">{tanggal(a.tanggal)} · {a.koli} koli · {angka(a.beratTagih)} kg</span>
                    <span className="num font-bold">{rupiah(a.grandTotal)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[980px] text-[13px]">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-left text-[11.5px] font-bold uppercase tracking-wide text-ink-3">
                  <th className="px-5 py-3">No. AWB</th>
                  <th className="px-3 py-3">Tanggal</th>
                  <th className="px-3 py-3">Rute</th>
                  <th className="px-3 py-3">Pengirim → Penerima</th>
                  <th className="px-3 py-3 text-right">Koli / Kg</th>
                  <th className="px-3 py-3 text-right">Total</th>
                  <th className="px-3 py-3">Bayar</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} className="border-b border-line last:border-0 hover:bg-ant-soft/40">
                    <td className="px-5 py-2.5"><AwbChip no={a.noAwb} href={`/transaksi/awb/${a.id}`} /></td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-ink-2">{tanggal(a.tanggal)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium">{a.asal.nama} <span className="text-kraft">→</span> {wilayahKab(a.tujuan).replace(/^(Kota|Kab\.) /, "")}</td>
                    <td className="max-w-[300px] px-3 py-2.5">
                      <p className="truncate font-medium">{a.pengirimNama}</p>
                      <p className="truncate text-[12px] text-ink-3">{a.penerimaNama}</p>
                    </td>
                    <td className="num whitespace-nowrap px-3 py-2.5 text-right">{a.koli} / {angka(a.beratTagih)}</td>
                    <td className="num whitespace-nowrap px-3 py-2.5 text-right font-semibold">{rupiah(a.grandTotal)}</td>
                    <td className="px-3 py-2.5">
                      <p className="text-[12px] text-ink-3">{METODE_BAYAR[a.metodeBayar]}</p>
                      {a.status !== "BATAL" && <StatusBadge status={isLunas(a) ? "LUNAS" : "BELUM"} kind="other" />}
                    </td>
                    <td className="px-5 py-2.5"><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/transaksi/awb"
          params={{ q, status, metode, dari: sp.dari, sampai: sp.sampai }} />
      </Card>
    </>
  );
}
