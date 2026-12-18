import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { METODE_BAYAR, angka, rupiah, tanggal } from "@/lib/format";
import Barcode from "@/components/ui/Barcode";
import PrintButton from "@/components/ui/PrintButton";
import AntMark, { Wordmark } from "@/components/brand/AntMark";

export const metadata = { title: "Cetak resi" };

/** Resi ukuran A6-ish (100 × 150 mm) — dua salinan: pengirim & arsip */
export default async function CetakAwb({ params }: { params: Promise<{ id: string }> }) {
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) notFound();
  const a = await prisma.awb.findUnique({ where: { id }, include: { asal: true, tujuan: true, layanan: true, moda: true, jenisKiriman: true } });
  if (!a) notFound();

  const copy = (label: string) => (
    <div className="mx-auto mb-6 w-[100mm] break-inside-avoid border-2 border-black text-[10px] leading-tight text-black print:mb-0 print:break-after-page">
      <div className="flex items-center justify-between border-b-2 border-black px-2 py-1.5">
        <div className="flex items-center gap-1.5"><AntMark size={22} /><span className="text-[13px]"><Wordmark /></span></div>
        <span className="text-[9px] font-bold uppercase">{label}</span>
      </div>
      <div className="flex flex-col items-center border-b border-black px-2 py-2">
        <Barcode value={a.noAwb} className="h-[16mm] w-[80mm]" />
        <span className="mt-1 font-mono text-[14px] font-bold tracking-[0.2em]">{a.noAwb}</span>
      </div>
      <div className="grid grid-cols-2 border-b border-black">
        <div className="border-r border-black p-1.5"><b>ASAL</b><p className="text-[15px] font-extrabold uppercase">{a.asal.nama}</p></div>
        <div className="p-1.5"><b>TUJUAN</b><p className="text-[15px] font-extrabold uppercase">{a.tujuan.nama}</p></div>
      </div>
      <div className="border-b border-black p-1.5">
        <b>PENGIRIM</b>
        <p className="font-semibold">{a.pengirimNama}</p>
        <p>{a.pengirimAlamat} {a.pengirimTelp}</p>
      </div>
      <div className="border-b border-black p-1.5">
        <b>PENERIMA</b>
        <p className="text-[12px] font-bold">{a.penerimaNama}</p>
        <p>{a.penerimaAlamat}</p>
        <p>{a.penerimaTelp}{a.penerimaPic ? ` · PIC ${a.penerimaPic}` : ""}</p>
      </div>
      <div className="grid grid-cols-4 border-b border-black text-center">
        {[["Koli", angka(a.koli)], ["Berat", `${angka(a.beratTagih)} kg`], ["Layanan", a.layanan?.nama ?? "-"], ["Moda", a.moda?.nama ?? "-"]].map(([k, v], i) => (
          <div key={k} className={i < 3 ? "border-r border-black p-1" : "p-1"}><p>{k}</p><p className="font-bold">{v}</p></div>
        ))}
      </div>
      <div className="flex items-center justify-between p-1.5">
        <span>{tanggal(a.tanggal)} · {a.jenisKiriman?.nama ?? ""} {a.isiBarang ?? ""}</span>
        <span className="text-right"><b>{METODE_BAYAR[a.metodeBayar]}</b><br /><span className="text-[12px] font-extrabold">{rupiah(a.grandTotal)}</span></span>
      </div>
    </div>
  );

  return (
    <div className="p-6 print:p-0">
      <div className="no-print mx-auto mb-6 flex w-[100mm] justify-end"><PrintButton /></div>
      {copy("Lembar pengirim")}
      {copy("Arsip kantor")}
    </div>
  );
}
