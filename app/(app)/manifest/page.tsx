import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { angka, tanggal } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import SearchBar from "@/components/ui/SearchBar";
import Pagination, { parsePage } from "@/components/ui/Pagination";
import EmptyState from "@/components/ui/EmptyState";
import StatusBadge from "@/components/ui/StatusBadge";
import { btn } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ManifestStatus, Prisma } from "@/lib/generated/prisma/client";

export const metadata = { title: "Manifest" };
const PAGE_SIZE = 20;

const TABS: { key: string; label: string; status?: ManifestStatus; hint: string }[] = [
  { key: "", label: "Semua", hint: "" },
  { key: "DISIAPKAN", label: "Disiapkan", status: "DISIAPKAN", hint: "Belum berangkat — AWB masih bisa ditambah/dikeluarkan" },
  { key: "BERANGKAT", label: "Check transit", status: "BERANGKAT", hint: "Sedang dalam perjalanan" },
  { key: "TIBA", label: "Check inbound", status: "TIBA", hint: "Sudah tiba di gudang tujuan" },
];

export default async function ManifestListPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; tab?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = parsePage(sp.page);
  const tab = TABS.find((t) => t.key === (sp.tab ?? "")) ?? TABS[0];
  const where: Prisma.ManifestWhereInput = {
    ...(tab.status ? { status: tab.status } : {}),
    ...(q ? { OR: [{ noManifest: { contains: q, mode: "insensitive" } }, { vehicle: { nopol: { contains: q, mode: "insensitive" } } }, { awb: { some: { noAwb: { contains: q } } } }] } : {}),
  };
  const [total, rows, counts] = await Promise.all([
    prisma.manifest.count({ where }),
    prisma.manifest.findMany({
      where, orderBy: [{ tanggal: "desc" }, { id: "desc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      include: { asal: true, tujuan: true, vehicle: true, driver: true, _count: { select: { awb: true } } },
    }),
    prisma.manifest.groupBy({ by: ["status"], _count: true }),
  ]);
  const agg = await prisma.awb.groupBy({ by: ["manifestId"], where: { manifestId: { in: rows.map((r) => r.id) } }, _sum: { koli: true, beratTagih: true } });
  const sum = new Map(agg.map((a) => [a.manifestId, a._sum]));
  const count = (s?: ManifestStatus) => (s ? counts.find((c) => c.status === s)?._count ?? 0 : counts.reduce((x, c) => x + c._count, 0));

  return (
    <>
      <PageHeader
        eyebrow="Customer Service"
        title="Manifest"
        description="Kelompokkan AWB satu rute ke satu armada, lalu tandai berangkat dan tiba — status semua AWB di dalamnya ikut berubah."
        actions={<Link href="/manifest/baru" className={btn("primary")}><Plus size={16} /> Buat manifest</Link>}
      />
      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key ? `/manifest?tab=${t.key}` : "/manifest"} title={t.hint}
            className={cn("flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition",
              t.key === tab.key ? "border-asphalt bg-asphalt text-white" : "border-line bg-surface text-ink-2 hover:border-line-strong")}>
            {t.label}
            <span className={cn("num rounded-full px-1.5 text-[11px]", t.key === tab.key ? "bg-ant text-asphalt" : "bg-black/5")}>{count(t.status)}</span>
          </Link>
        ))}
      </div>
      <Card className="overflow-hidden">
        <SearchBar q={q} placeholder="No. manifest, no. polisi, atau no. AWB di dalamnya…">
          {tab.key && <input type="hidden" name="tab" value={tab.key} />}
        </SearchBar>
        {rows.length === 0 ? (
          <EmptyState title="Belum ada manifest di sini">Buat manifest dari AWB yang masih berstatus Entry.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[13.5px]">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-left text-[11.5px] font-bold uppercase tracking-wide text-ink-3">
                  <th className="px-5 py-3">No. Manifest</th>
                  <th className="px-3 py-3">Tanggal</th>
                  <th className="px-3 py-3">Rute</th>
                  <th className="px-3 py-3">Armada</th>
                  <th className="px-3 py-3 text-right">AWB</th>
                  <th className="px-3 py-3 text-right">Koli / Kg</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => {
                  const s = sum.get(m.id);
                  return (
                    <tr key={m.id} className="border-b border-line last:border-0 hover:bg-ant-soft/40">
                      <td className="px-5 py-3"><Link href={`/manifest/${m.id}`} className="awb-no text-[13px] hover:underline">{m.noManifest}</Link></td>
                      <td className="whitespace-nowrap px-3 py-3 text-ink-2">{tanggal(m.tanggal)}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-semibold">{m.asal.nama} <span className="text-kraft">→</span> {m.tujuan.nama}</td>
                      <td className="px-3 py-3">
                        <p className="font-mono text-[12.5px]">{m.vehicle?.nopol ?? "-"}</p>
                        <p className="text-[12px] text-ink-3">{m.driver?.nama ?? "Driver belum diisi"}</p>
                      </td>
                      <td className="num px-3 py-3 text-right font-semibold">{m._count.awb}</td>
                      <td className="num whitespace-nowrap px-3 py-3 text-right">{angka(s?.koli ?? 0)} / {angka(s?.beratTagih ?? 0)}</td>
                      <td className="px-5 py-3"><StatusBadge status={m.status} kind="manifest" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/manifest" params={{ q, tab: tab.key }} />
      </Card>
    </>
  );
}
