import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Printer, Wallet, Ban, PackageCheck, Truck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { batalAwb, tandaiTerkirim } from "@/lib/actions/awb";
import { METODE_BAYAR, angka, rupiah, tanggal, tanggalJam } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import StatusBadge from "@/components/ui/StatusBadge";
import Barcode from "@/components/ui/Barcode";
import SubmitButton from "@/components/ui/SubmitButton";
import { btn } from "@/components/ui/button";
import { inputCls } from "@/components/ui/form";
import { cn } from "@/lib/utils";

export const metadata = { title: "Detail AWB" };

export default async function AwbDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) notFound();
  const a = await prisma.awb.findUnique({
    where: { id },
    include: {
      asal: { include: { provinsi: true } }, tujuan: { include: { provinsi: true } }, layanan: true, moda: true, jenisKiriman: true,
      customer: true, createdBy: true,
      manifest: { include: { vehicle: true, driver: true } },
      paymentItems: { include: { payment: true }, orderBy: { id: "asc" } },
    },
  });
  if (!a) notFound();

  const aktifPay = a.paymentItems.filter((i) => i.payment.status === "AKTIF");
  const dibayar = aktifPay.reduce((s, i) => s + i.jumlah, 0);
  const sisa = Math.max(0, a.grandTotal - dibayar);
  const batal = a.status === "BATAL";

  const steps = [
    { key: "ENTRY", label: "Entry di counter", at: a.createdAt },
    { key: "MANIFEST", label: "Masuk manifest", at: a.manifest?.createdAt },
    { key: "BERANGKAT", label: "Berangkat", at: a.manifest?.berangkatAt },
    { key: "TIBA", label: "Tiba di tujuan", at: a.manifest?.tibaAt },
    { key: "TERKIRIM", label: a.diterimaOleh ? `Diterima ${a.diterimaOleh}` : "Diterima penerima", at: a.diterimaAt },
  ];
  const order = ["ENTRY", "MANIFEST", "BERANGKAT", "TIBA", "TERKIRIM"];
  const reached = batal ? 0 : order.indexOf(a.status);
  const biayaTambahan = a.biayaHandling + a.biayaPacking + a.biayaAsuransi + a.biayaLain;
  const diskon = Math.round((a.biayaKirim * a.diskonPersen) / 100);

  return (
    <>
      <PageHeader
        back={{ href: "/transaksi/awb", label: "On Site (AWB)" }}
        eyebrow="Detail AWB"
        title={<span className="awb-no">{a.noAwb}</span>}
        actions={
          <>
            <Link href={`/cetak/awb/${a.id}`} target="_blank" className={btn("outline")}><Printer size={16} /> Cetak resi</Link>
            {a.status === "ENTRY" && aktifPay.length === 0 && (
              <Link href={`/transaksi/awb/${a.id}/edit`} className={btn("outline")}><Pencil size={15} /> Ubah</Link>
            )}
            {!batal && sisa > 0 && (
              <Link href={`/pembayaran/baru?awb=${a.id}`} className={btn("primary")}><Wallet size={16} /> Terima pembayaran</Link>
            )}
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          {/* Label pengiriman */}
          <Card className="overflow-hidden">
            <div className="tape h-2" />
            <div className="grid gap-0 md:grid-cols-[1fr_auto]">
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={a.status} />
                  <span className="text-[12.5px] text-ink-3">{tanggal(a.tanggal)} · dibuat {a.createdBy.nama}</span>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">Asal</p>
                    <p className="font-display text-[22px] font-bold leading-tight sm:text-[26px]">{a.asal.nama}</p>
                    <p className="text-[12px] text-ink-3">{a.asal.provinsi.nama}</p>
                  </div>
                  <div className="flex flex-1 items-center gap-1 px-2 text-kraft" aria-hidden>
                    <span className="h-px flex-1 border-t-2 border-dashed border-kraft/60" />
                    <Truck size={20} />
                    <span className="h-px flex-1 border-t-2 border-dashed border-kraft/60" />
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">Tujuan</p>
                    <p className="font-display text-[22px] font-bold leading-tight sm:text-[26px]">{a.tujuan.nama}</p>
                    <p className="text-[12px] text-ink-3">{a.tujuan.provinsi.nama}</p>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-center justify-center gap-1.5 border-t border-dashed border-line-strong p-5 md:border-l md:border-t-0">
                <Barcode value={a.noAwb} className="h-14 w-48" />
                <span className="awb-no text-[13px] tracking-[0.2em]">{a.noAwb}</span>
              </div>
            </div>
            <div className="perforation mx-5" />
            <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
              <Party title="Pengirim" nama={a.pengirimNama} alamat={a.pengirimAlamat} telp={a.pengirimTelp} extra={a.customer ? `Customer: ${a.customer.nama}` : "Pelanggan umum"} />
              <Party title="Penerima" nama={a.penerimaNama} alamat={a.penerimaAlamat} telp={a.penerimaTelp} extra={a.penerimaPic ? `PIC: ${a.penerimaPic}` : undefined} />
            </div>
            <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
              {[
                ["Layanan", `${a.layanan?.nama ?? "-"} · ${a.moda?.nama ?? "-"}`],
                ["Isi", `${a.jenisKiriman?.nama ?? ""} ${a.isiBarang ?? ""}`.trim() || "-"],
                ["Koli", angka(a.koli)],
                ["Berat tagih", `${angka(a.beratTagih)} kg`],
              ].map(([k, v]) => (
                <div key={k} className="bg-surface px-5 py-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-ink-3">{k}</p>
                  <p className="mt-0.5 truncate text-[14px] font-semibold">{v}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Perjalanan */}
          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 font-display text-[16px] font-bold">Perjalanan barang</h2>
            {batal ? (
              <p className="rounded-xl bg-stop-soft px-4 py-3 text-[13.5px] text-stop">Dibatalkan. Alasan: {a.batalAlasan}</p>
            ) : (
              <ol className="grid gap-3 sm:grid-cols-5">
                {steps.map((s, i) => (
                  <li key={s.key} className="relative">
                    <div className={cn("mb-2 h-1.5 rounded-full", i <= reached ? "bg-ant" : "bg-line")} />
                    <p className={cn("text-[13px] font-semibold", i > reached && "text-ink-3")}>{s.label}</p>
                    <p className="text-[12px] text-ink-3">{i <= reached && s.at ? tanggalJam(s.at) : "—"}</p>
                  </li>
                ))}
              </ol>
            )}
            {a.manifest && (
              <p className="mt-4 text-[13px] text-ink-2">
                Manifest <Link href={`/manifest/${a.manifest.id}`} className="awb-no font-semibold underline">{a.manifest.noManifest}</Link>
                {a.manifest.vehicle ? ` · ${a.manifest.vehicle.nopol}` : ""}{a.manifest.driver ? ` · ${a.manifest.driver.nama}` : ""}
              </p>
            )}
            {a.status === "TIBA" && (
              <form action={tandaiTerkirim.bind(null, a.id)} className="mt-4 flex flex-wrap items-end gap-2 rounded-xl border border-line bg-surface-2 p-4">
                <label className="min-w-[220px] flex-1">
                  <span className="mb-1.5 block text-[12.5px] font-semibold text-ink-2">Diterima oleh</span>
                  <input name="diterimaOleh" required defaultValue={a.penerimaPic ?? ""} className={inputCls} />
                </label>
                <SubmitButton variant="dark"><PackageCheck size={16} /> Tandai terkirim</SubmitButton>
              </form>
            )}
          </Card>
        </div>

        <aside className="space-y-5">
          <Card className="overflow-hidden">
            <div className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[16px] font-bold">Biaya</h2>
                <span className="text-[12.5px] font-semibold text-ink-2">{METODE_BAYAR[a.metodeBayar]}</span>
              </div>
              <dl className="mt-3 space-y-2 text-[13px]">
                <Line k={`Biaya kirim (${angka(a.beratTagih)} kg × ${rupiah(a.hargaPerKg)})`} v={rupiah(a.biayaKirim)} />
                {diskon > 0 && <Line k={`Diskon ${angka(a.diskonPersen, 2)}%`} v={`− ${rupiah(diskon)}`} />}
                {biayaTambahan > 0 && <Line k="Handling, packing, asuransi, lain" v={rupiah(biayaTambahan)} />}
                {a.ppnPersen > 0 && <Line k={`PPN ${angka(a.ppnPersen, 2)}%`} v="termasuk" />}
                {a.hargaManual && <p className="text-[12px] text-wait">Harga diisi manual.</p>}
              </dl>
            </div>
            <div className="flex items-end justify-between bg-asphalt px-5 py-4 text-white">
              <span className="text-[12px] font-semibold uppercase tracking-wide text-white/60">Grand total</span>
              <span className="num font-display text-[24px] font-bold text-ant">{rupiah(a.grandTotal)}</span>
            </div>
            {!batal && (
              <div className="space-y-1.5 p-5 text-[13px]">
                <Line k="Sudah dibayar" v={rupiah(dibayar)} />
                <Line k="Sisa" v={rupiah(sisa)} strong />
                <div className="pt-1"><StatusBadge status={sisa === 0 ? "LUNAS" : "BELUM"} kind="other" /></div>
              </div>
            )}
          </Card>

          {a.paymentItems.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-3 font-display text-[15px] font-bold">Riwayat pembayaran</h2>
              <ul className="space-y-2.5">
                {a.paymentItems.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-2 text-[13px]">
                    <Link href={`/pembayaran/${i.payment.id}`} className="awb-no text-[12.5px] underline">{i.payment.noPayment}</Link>
                    <span className="num font-semibold">{rupiah(i.jumlah)}</span>
                    <StatusBadge status={i.payment.status} kind="payment" />
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {a.status === "ENTRY" && aktifPay.length === 0 && (user.role === "ADMIN" || a.createdById === user.id) && (
            <Card className="p-5">
              <h2 className="font-display text-[15px] font-bold">Batalkan AWB</h2>
              <p className="mb-3 mt-1 text-[12.5px] text-ink-3">Resi tidak dihapus — statusnya jadi Batal dan tetap tercatat.</p>
              <form action={batalAwb.bind(null, a.id)} className="space-y-2">
                <input name="alasan" required placeholder="Alasan pembatalan" className={inputCls} />
                <SubmitButton variant="danger" confirm={`Batalkan AWB ${a.noAwb}?`} pendingText="Membatalkan…" className="w-full">
                  <Ban size={15} /> Batalkan AWB
                </SubmitButton>
              </form>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}

function Party({ title, nama, alamat, telp, extra }: { title: string; nama: string; alamat: string | null; telp: string | null; extra?: string }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">{title}</p>
      <p className="mt-1 text-[15px] font-bold">{nama}</p>
      {alamat && <p className="text-[13px] text-ink-2">{alamat}</p>}
      {telp && <p className="num text-[13px] text-ink-2">{telp}</p>}
      {extra && <p className="mt-1 text-[12px] text-ink-3">{extra}</p>}
    </div>
  );
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-3">{k}</dt>
      <dd className={cn("num whitespace-nowrap", strong ? "font-bold" : "font-semibold")}>{v}</dd>
    </div>
  );
}
