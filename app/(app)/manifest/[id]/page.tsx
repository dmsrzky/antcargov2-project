import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer, Truck, MapPinCheck, Trash2, X } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addToManifest, deleteManifest, removeFromManifest, updateManifestStatus } from "@/lib/actions/manifest";
import { angka, rupiah, tanggal, tanggalJam } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import StatusBadge from "@/components/ui/StatusBadge";
import AwbChip from "@/components/ui/AwbChip";
import SubmitButton from "@/components/ui/SubmitButton";
import EmptyState from "@/components/ui/EmptyState";
import { btn } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata = { title: "Detail manifest" };

export default async function ManifestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) notFound();
  const m = await prisma.manifest.findUnique({
    where: { id },
    include: {
      asal: true, tujuan: true, moda: true, vehicle: { include: { vehicleType: true } }, driver: true, createdBy: true,
      awb: { orderBy: { tanggal: "asc" } },
    },
  });
  if (!m) notFound();
  const siap = m.status === "DISIAPKAN";
  const kandidat = siap
    ? await prisma.awb.findMany({ where: { status: "ENTRY", manifestId: null, asalId: m.asalId, tujuanId: m.tujuanId }, orderBy: { tanggal: "asc" }, take: 100 })
    : [];
  const totKoli = m.awb.reduce((s, a) => s + a.koli, 0);
  const totBerat = m.awb.reduce((s, a) => s + a.beratTagih, 0);
  const totNilai = m.awb.reduce((s, a) => s + a.grandTotal, 0);

  const steps = [
    { label: "Disiapkan", at: m.createdAt, done: true },
    { label: "Berangkat", at: m.berangkatAt, done: m.status !== "DISIAPKAN" },
    { label: "Tiba", at: m.tibaAt, done: m.status === "TIBA" },
  ];

  return (
    <>
      <PageHeader
        back={{ href: "/manifest", label: "Manifest" }}
        eyebrow="Detail manifest"
        title={<span className="awb-no">{m.noManifest}</span>}
        actions={
          <>
            <Link href={`/cetak/manifest/${m.id}`} target="_blank" className={btn("outline")}><Printer size={16} /> Cetak</Link>
            {siap && (
              <form action={updateManifestStatus.bind(null, m.id, "BERANGKAT")}>
                <SubmitButton variant="primary" confirm={`Berangkatkan manifest ini (${m.awb.length} AWB)? Setelah berangkat, isi manifest tidak bisa diubah.`} pendingText="Memproses…">
                  <Truck size={16} /> Berangkatkan
                </SubmitButton>
              </form>
            )}
            {m.status === "BERANGKAT" && (
              <form action={updateManifestStatus.bind(null, m.id, "TIBA")}>
                <SubmitButton variant="primary" confirm="Tandai manifest ini sudah tiba di gudang tujuan?" pendingText="Memproses…">
                  <MapPinCheck size={16} /> Tandai tiba
                </SubmitButton>
              </form>
            )}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <Card className="overflow-hidden">
            <div className="tape h-2" />
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
              <div>
                <StatusBadge status={m.status} kind="manifest" />
                <p className="mt-3 font-display text-[26px] font-bold leading-tight">{m.asal.nama} <span className="text-kraft">→</span> {m.tujuan.nama}</p>
                <p className="text-[13px] text-ink-3">{tanggal(m.tanggal)} · {m.moda?.nama ?? "-"} · dibuat {m.createdBy.nama}</p>
              </div>
              <div className="grid grid-cols-3 gap-6 text-center">
                {[["AWB", angka(m.awb.length)], ["Koli", angka(totKoli)], ["Kg", angka(totBerat)]].map(([k, v]) => (
                  <div key={k}><p className="num font-display text-[26px] font-bold">{v}</p><p className="text-[11px] font-bold uppercase tracking-wide text-ink-3">{k}</p></div>
                ))}
              </div>
            </div>
            <div className="perforation mx-5" />
            <ol className="grid grid-cols-3 gap-3 p-5 sm:px-6">
              {steps.map((s) => (
                <li key={s.label}>
                  <div className={cn("mb-2 h-1.5 rounded-full", s.done ? "bg-ant" : "bg-line")} />
                  <p className={cn("text-[13px] font-semibold", !s.done && "text-ink-3")}>{s.label}</p>
                  <p className="text-[12px] text-ink-3">{s.done && s.at ? tanggalJam(s.at) : "—"}</p>
                </li>
              ))}
            </ol>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-4"><h2 className="font-display text-[16px] font-bold">Isi manifest</h2></div>
            {m.awb.length === 0 ? (
              <EmptyState title="Manifest masih kosong">Tambahkan AWB dari daftar di bawah.</EmptyState>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-[13px]">
                  <thead>
                    <tr className="border-b border-line bg-surface-2 text-left text-[11.5px] font-bold uppercase tracking-wide text-ink-3">
                      <th className="px-5 py-3">AWB</th><th className="px-3 py-3">Penerima</th><th className="px-3 py-3 text-right">Koli</th>
                      <th className="px-3 py-3 text-right">Kg</th><th className="px-3 py-3">Status</th>{siap && <th className="w-px px-3 py-3" />}
                    </tr>
                  </thead>
                  <tbody>
                    {m.awb.map((a) => (
                      <tr key={a.id} className="border-b border-line last:border-0">
                        <td className="px-5 py-2.5"><AwbChip no={a.noAwb} href={`/transaksi/awb/${a.id}`} /></td>
                        <td className="px-3 py-2.5"><p className="font-medium">{a.penerimaNama}</p><p className="text-[12px] text-ink-3">dari {a.pengirimNama}</p></td>
                        <td className="num px-3 py-2.5 text-right">{a.koli}</td>
                        <td className="num px-3 py-2.5 text-right">{angka(a.beratTagih)}</td>
                        <td className="px-3 py-2.5"><StatusBadge status={a.status} /></td>
                        {siap && (
                          <td className="px-3 py-2">
                            <form action={removeFromManifest.bind(null, m.id, a.id)}>
                              <SubmitButton variant="ghost" size="sm" pendingText="…" confirm={`Keluarkan ${a.noAwb} dari manifest?`}><X size={14} /></SubmitButton>
                            </form>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {siap && kandidat.length > 0 && (
            <Card className="overflow-hidden">
              <form action={addToManifest.bind(null, m.id)}>
                <div className="flex items-center justify-between border-b border-line px-5 py-4">
                  <div>
                    <h2 className="font-display text-[16px] font-bold">AWB lain di rute ini</h2>
                    <p className="text-[13px] text-ink-3">{kandidat.length} AWB Entry belum dimanifest.</p>
                  </div>
                  <SubmitButton variant="dark" size="sm" pendingText="Menambah…">Tambahkan yang dicentang</SubmitButton>
                </div>
                <ul className="divide-y divide-line">
                  {kandidat.map((a) => (
                    <li key={a.id}>
                      <label className="flex cursor-pointer items-center gap-4 px-5 py-2.5 hover:bg-ant-soft/40">
                        <input type="checkbox" name="awbId" value={a.id} className="size-4.5 accent-asphalt" />
                        <span className="awb-no w-[130px] text-[13px]">{a.noAwb}</span>
                        <span className="flex-1 truncate text-[13px]">{a.penerimaNama}</span>
                        <span className="num text-[13px] text-ink-3">{a.koli} koli · {angka(a.beratTagih)} kg</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </form>
            </Card>
          )}
        </div>

        <aside className="space-y-5">
          <Card className="p-5">
            <h2 className="mb-3 font-display text-[15px] font-bold">Armada</h2>
            <dl className="space-y-2.5 text-[13px]">
              <div><dt className="text-ink-3">Kendaraan</dt><dd className="font-semibold">{m.vehicle ? `${m.vehicle.nopol} · ${m.vehicle.nama}` : "-"}</dd></div>
              <div><dt className="text-ink-3">Tipe</dt><dd className="font-semibold">{m.vehicle?.vehicleType?.nama ?? "-"}</dd></div>
              <div><dt className="text-ink-3">Driver</dt><dd className="font-semibold">{m.driver ? `${m.driver.nama}${m.driver.telp ? ` · ${m.driver.telp}` : ""}` : "-"}</dd></div>
              {m.keterangan && <div><dt className="text-ink-3">Keterangan</dt><dd>{m.keterangan}</dd></div>}
              <div><dt className="text-ink-3">Nilai kiriman</dt><dd className="num font-semibold">{rupiah(totNilai)}</dd></div>
            </dl>
          </Card>
          {siap && (
            <Card className="p-5">
              <h2 className="font-display text-[15px] font-bold">Hapus manifest</h2>
              <p className="mb-3 mt-1 text-[12.5px] text-ink-3">Semua AWB di dalamnya kembali ke status Entry.</p>
              <form action={deleteManifest.bind(null, m.id)}>
                <SubmitButton variant="danger" className="w-full" confirm="Hapus manifest ini?" pendingText="Menghapus…"><Trash2 size={15} /> Hapus manifest</SubmitButton>
              </form>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
