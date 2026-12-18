import Link from "next/link";
import { ArrowRight, Plus, Truck, Wallet, FileBarChart } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { METODE_BAYAR, angka, rupiah, tanggal } from "@/lib/format";
import Card from "@/components/ui/Card";
import AwbChip from "@/components/ui/AwbChip";
import StatusBadge from "@/components/ui/StatusBadge";
import { btn } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MetodeBayar } from "@/lib/generated/prisma/client";

export const metadata = { title: "Dashboard" };

function startOfMonthJakarta(offset = 0) {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return new Date(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01T00:00:00+07:00`);
}
function startOfTodayJakarta() {
  const s = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  return new Date(`${s}T00:00:00+07:00`);
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ forbidden?: string }> }) {
  const user = await requireUser();
  const { forbidden } = await searchParams;
  const bulanIni = startOfMonthJakarta();
  const hariIni = startOfTodayJakarta();
  const enamBulan = startOfMonthJakarta(-5);

  const [statusCounts, terkirimBulan, hariIniAgg, perMetode, perBulan, piutang, terbaru] = await Promise.all([
    prisma.awb.groupBy({ by: ["status"], where: { status: { in: ["ENTRY", "MANIFEST", "BERANGKAT", "TIBA"] } }, _count: true }),
    prisma.awb.count({ where: { status: "TERKIRIM", diterimaAt: { gte: bulanIni } } }),
    prisma.awb.aggregate({ where: { tanggal: { gte: hariIni }, status: { not: "BATAL" } }, _count: true, _sum: { grandTotal: true, koli: true } }),
    prisma.awb.groupBy({ by: ["metodeBayar"], where: { tanggal: { gte: bulanIni }, status: { not: "BATAL" } }, _sum: { grandTotal: true }, _count: true }),
    prisma.$queryRaw<{ bulan: Date; total: bigint; jumlah: bigint }[]>`
      SELECT date_trunc('month', ("tanggal" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta') AS bulan,
             COALESCE(SUM("grandTotal"), 0)::bigint AS total, COUNT(*)::bigint AS jumlah
      FROM awb WHERE "tanggal" >= ${enamBulan} AND status <> 'BATAL'
      GROUP BY 1 ORDER BY 1`,
    prisma.$queryRaw<{ customerId: number | null; nama: string | null; sisa: bigint; jumlah: bigint }[]>`
      SELECT a."customerId", c.nama, SUM(a."grandTotal" - COALESCE(p.dibayar, 0))::bigint AS sisa, COUNT(*)::bigint AS jumlah
      FROM awb a
      LEFT JOIN customer c ON c.id = a."customerId"
      LEFT JOIN (
        SELECT pi."awbId", SUM(pi.jumlah) AS dibayar FROM payment_item pi
        JOIN payment p ON p.id = pi."paymentId" AND p.status = 'AKTIF' GROUP BY pi."awbId"
      ) p ON p."awbId" = a.id
      WHERE a.status <> 'BATAL' AND a."grandTotal" > COALESCE(p.dibayar, 0)
      GROUP BY a."customerId", c.nama ORDER BY sisa DESC`,
    prisma.awb.findMany({ orderBy: { id: "desc" }, take: 6, include: { asal: true, tujuan: true } }),
  ]);

  const count = (s: string) => statusCounts.find((c) => c.status === s)?._count ?? 0;
  const pipeline = [
    { key: "ENTRY", label: "Entry", sub: "di gudang asal", href: "/transaksi/awb?status=ENTRY", n: count("ENTRY") },
    { key: "MANIFEST", label: "Dimanifest", sub: "menunggu berangkat", href: "/manifest?tab=DISIAPKAN", n: count("MANIFEST") },
    { key: "BERANGKAT", label: "Berangkat", sub: "dalam perjalanan", href: "/manifest?tab=BERANGKAT", n: count("BERANGKAT") },
    { key: "TIBA", label: "Tiba", sub: "belum diterima", href: "/transaksi/awb?status=TIBA", n: count("TIBA") },
    { key: "TERKIRIM", label: "Terkirim", sub: "bulan ini", href: "/transaksi/awb?status=TERKIRIM", n: terkirimBulan },
  ];
  const totalPiutang = piutang.reduce((s, p) => s + Number(p.sisa), 0);

  // 6 bulan, isi 0 untuk bulan tanpa transaksi
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = startOfMonthJakarta(i - 5);
    const key = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" }).format(d);
    const row = perBulan.find((r) => r.bulan.toISOString().slice(0, 7) === key);
    const [y, m] = key.split("-").map(Number);
    return { label: `${BULAN[m - 1]}${m === 1 ? ` ${String(y).slice(2)}` : ""}`, total: Number(row?.total ?? 0), jumlah: Number(row?.jumlah ?? 0) };
  });
  const maxBulan = Math.max(1, ...months.map((m) => m.total));
  const omzetBulan = perMetode.reduce((s, m) => s + (m._sum.grandTotal ?? 0), 0);

  const jam = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "numeric", hour12: false }).format(new Date()));
  const sapa = jam < 11 ? "Selamat pagi" : jam < 15 ? "Selamat siang" : jam < 18 ? "Selamat sore" : "Selamat malam";

  return (
    <>
      {forbidden && (
        <p className="mb-4 rounded-xl bg-stop-soft px-4 py-3 text-[13.5px] font-medium text-stop">Halaman itu khusus admin.</p>
      )}
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] font-medium text-ink-3">{tanggal(new Date())}</p>
          <h1 className="font-display text-[28px] font-bold tracking-tight sm:text-[32px]">{sapa}, {user.nama.split(" ")[0]}.</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/manifest/baru" className={btn("outline")}><Truck size={16} /> Buat manifest</Link>
          <Link href="/transaksi/awb/baru" className={btn("primary")}><Plus size={16} /> AWB baru</Link>
        </div>
      </header>

      {/* Papan alur barang — elemen utama dashboard */}
      <Card className="mb-5 overflow-hidden">
        <div className="tape h-2" />
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5 sm:px-6">
          <h2 className="font-display text-[17px] font-bold">Posisi barang sekarang</h2>
          <p className="text-[12.5px] text-ink-3">Klik tahap untuk melihat resinya</p>
        </div>
        <ol className="grid grid-cols-2 gap-px bg-line p-px sm:grid-cols-5 sm:gap-3 sm:bg-transparent sm:p-5 sm:pt-4">
          {pipeline.map((p, i) => (
            <li key={p.key} className={cn("bg-surface", i === 4 && "col-span-2 sm:col-span-1")}>
              <Link href={p.href} className="group relative flex h-full flex-col px-4 py-4 transition hover:bg-ant-soft/50 sm:rounded-xl sm:border sm:border-line sm:hover:border-asphalt">
                <span className="flex items-center justify-between">
                  <StatusBadge status={p.key} />
                  {i < 4 && <ArrowRight size={15} className="hidden text-kraft transition group-hover:translate-x-0.5 sm:block" />}
                </span>
                <span className="num mt-3 font-display text-[34px] font-bold leading-none">{angka(p.n)}</span>
                <span className="mt-1 text-[12.5px] text-ink-3">resi {p.sub}</span>
              </Link>
            </li>
          ))}
        </ol>
      </Card>

      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <Card className="p-5 sm:p-6">
          <p className="text-[12px] font-bold uppercase tracking-wide text-ink-3">Hari ini</p>
          <p className="num mt-2 font-display text-[30px] font-bold leading-none">{angka(hariIniAgg._count)} <span className="text-[15px] font-semibold text-ink-3">resi</span></p>
          <p className="num mt-1 text-[13px] text-ink-2">{angka(hariIniAgg._sum.koli ?? 0)} koli · {rupiah(hariIniAgg._sum.grandTotal ?? 0)}</p>
          <div className="perforation -mx-1 my-5" />
          <p className="text-[12px] font-bold uppercase tracking-wide text-ink-3">Piutang belum dibayar</p>
          <p className="num mt-2 font-display text-[26px] font-bold leading-none">{rupiah(totalPiutang)}</p>
          <ul className="mt-3 space-y-1.5 text-[13px]">
            {piutang.slice(0, 4).map((p) => (
              <li key={p.customerId ?? 0} className="flex justify-between gap-3">
                <span className="truncate text-ink-2">{p.nama ?? "Pelanggan umum"} <span className="text-ink-3">· {Number(p.jumlah)} AWB</span></span>
                <span className="num shrink-0 font-semibold">{rupiah(Number(p.sisa))}</span>
              </li>
            ))}
          </ul>
          <Link href="/pembayaran/baru" className={btn("outline", "sm", "mt-4")}><Wallet size={14} /> Terima pembayaran</Link>
        </Card>

        <Card className="p-5 sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[17px] font-bold">Transaksi per bulan</h2>
            <p className="num text-[13px] text-ink-3">Bulan ini <b className="text-ink">{rupiah(omzetBulan)}</b></p>
          </div>
          <div className="mt-6 flex h-[190px] items-end gap-3 sm:gap-5" role="img" aria-label="Grafik nilai transaksi 6 bulan terakhir">
            {months.map((m, i) => (
              <div key={m.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="num whitespace-nowrap text-[11px] font-semibold text-ink-2 opacity-0 transition group-hover:opacity-100">
                  {m.total >= 1e6 ? `${angka(m.total / 1e6, 1)} jt` : rupiah(m.total)}
                </span>
                <div
                  className={cn("w-full max-w-[56px] rounded-t-lg transition-all", i === 5 ? "bg-ant" : "bg-kraft/45 group-hover:bg-kraft/70")}
                  style={{ height: `${Math.max(3, (m.total / maxBulan) * 150)}px` }}
                  title={`${m.label}: ${rupiah(m.total)} · ${m.jumlah} resi`}
                />
                <span className={cn("text-[12px]", i === 5 ? "font-bold text-ink" : "text-ink-3")}>{m.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-4">
            {(Object.keys(METODE_BAYAR) as MetodeBayar[]).map((k) => {
              const row = perMetode.find((p) => p.metodeBayar === k);
              return (
                <div key={k}>
                  <p className="text-[12px] font-semibold text-ink-3">{METODE_BAYAR[k]}</p>
                  <p className="num text-[15px] font-bold">{rupiah(row?._sum.grandTotal ?? 0)}</p>
                  <p className="num text-[11.5px] text-ink-3">{row?._count ?? 0} resi bulan ini</p>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
          <h2 className="font-display text-[17px] font-bold">Resi terakhir dibuat</h2>
          <div className="flex gap-2">
            <Link href="/laporan/detail-transaksi" className={btn("ghost", "sm")}><FileBarChart size={14} /> Laporan</Link>
            <Link href="/transaksi/awb" className={btn("ghost", "sm")}>Semua resi <ArrowRight size={14} /></Link>
          </div>
        </div>
        <ul className="divide-y divide-line">
          {terbaru.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 sm:px-6">
              <AwbChip no={a.noAwb} href={`/transaksi/awb/${a.id}`} />
              <span className="min-w-0 flex-1 truncate text-[13.5px]"><b>{a.asal.nama} → {a.tujuan.nama}</b> <span className="text-ink-3">· {a.penerimaNama}</span></span>
              <span className="num text-[13.5px] font-semibold">{rupiah(a.grandTotal)}</span>
              <StatusBadge status={a.status} />
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
