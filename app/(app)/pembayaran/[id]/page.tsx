import { notFound } from "next/navigation";
import { Ban } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { batalPayment } from "@/lib/actions/payment";
import { METODE_BAYAR, rupiah, tanggal, tanggalJam } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import StatusBadge from "@/components/ui/StatusBadge";
import AwbChip from "@/components/ui/AwbChip";
import SubmitButton from "@/components/ui/SubmitButton";
import { inputCls } from "@/components/ui/form";

export const metadata = { title: "Detail payment" };

export default async function PaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) notFound();
  const p = await prisma.payment.findUnique({
    where: { id },
    include: { customer: true, createdBy: true, batalBy: true, items: { include: { awb: { include: { asal: true, tujuan: true } } } } },
  });
  if (!p) notFound();
  const batal = p.status === "BATAL";
  return (
    <>
      <PageHeader back={{ href: batal ? "/pembayaran/batal" : "/pembayaran", label: batal ? "List Batal Payment" : "List Payment" }}
        eyebrow="Detail payment" title={<span className="awb-no">{p.noPayment}</span>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
            <div>
              <StatusBadge status={p.status} kind="payment" />
              <p className="mt-3 font-display text-[22px] font-bold">{p.customer?.nama ?? "Pelanggan umum"}</p>
              <p className="text-[13px] text-ink-3">{tanggal(p.tanggal)} · {METODE_BAYAR[p.metode]}{p.bankNama ? ` · ${p.bankNama}` : ""}{p.noReferensi ? ` · ref ${p.noReferensi}` : ""}</p>
            </div>
            <p className={`num font-display text-[30px] font-bold ${batal ? "text-ink-3 line-through" : ""}`}>{rupiah(p.jumlah)}</p>
          </div>
          <div className="perforation mx-5" />
          <table className="w-full text-[13.5px]">
            <tbody>
              {p.items.map((i) => (
                <tr key={i.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3"><AwbChip no={i.awb.noAwb} href={`/transaksi/awb/${i.awb.id}`} /></td>
                  <td className="px-3 py-3"><p className="font-medium">{i.awb.penerimaNama}</p><p className="text-[12px] text-ink-3">{i.awb.asal.nama} → {i.awb.tujuan.nama}</p></td>
                  <td className="num px-5 py-3 text-right font-semibold">{rupiah(i.jumlah)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <aside className="space-y-5">
          <Card className="p-5 text-[13px]">
            <dl className="space-y-2.5">
              <div><dt className="text-ink-3">Diterima oleh</dt><dd className="font-semibold">{p.createdBy.nama} · {tanggalJam(p.createdAt)}</dd></div>
              {p.keterangan && <div><dt className="text-ink-3">Keterangan</dt><dd>{p.keterangan}</dd></div>}
              {batal && (
                <div className="rounded-xl bg-stop-soft p-3 text-stop">
                  <dt className="font-semibold">Dibatalkan {p.batalBy?.nama} · {tanggalJam(p.batalAt)}</dt>
                  <dd>Alasan: {p.batalAlasan}</dd>
                </div>
              )}
            </dl>
          </Card>
          {!batal && user.role === "ADMIN" && (
            <Card className="p-5">
              <h2 className="font-display text-[15px] font-bold">Batalkan pembayaran</h2>
              <p className="mb-3 mt-1 text-[12.5px] text-ink-3">Data tidak dihapus — pindah ke List Batal Payment, dan AWB-nya kembali belum bayar.</p>
              <form action={batalPayment.bind(null, p.id)} className="space-y-2">
                <input name="alasan" required placeholder="Alasan pembatalan" className={inputCls} />
                <SubmitButton variant="danger" className="w-full" confirm={`Batalkan ${p.noPayment}?`} pendingText="Membatalkan…"><Ban size={15} /> Batalkan</SubmitButton>
              </form>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
