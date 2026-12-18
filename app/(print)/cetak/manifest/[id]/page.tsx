import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { angka, tanggal } from "@/lib/format";
import PrintButton from "@/components/ui/PrintButton";
import AntMark, { Wordmark } from "@/components/brand/AntMark";
import Barcode from "@/components/ui/Barcode";

export const metadata = { title: "Cetak manifest" };

export default async function CetakManifest({ params }: { params: Promise<{ id: string }> }) {
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) notFound();
  const m = await prisma.manifest.findUnique({
    where: { id },
    include: { asal: true, tujuan: true, moda: true, vehicle: true, driver: true, awb: { orderBy: { tanggal: "asc" } } },
  });
  if (!m) notFound();
  return (
    <div className="mx-auto max-w-[210mm] p-8 text-[11px] text-black print:p-0">
      <div className="no-print mb-6 flex justify-end"><PrintButton /></div>
      <div className="flex items-start justify-between border-b-2 border-black pb-3">
        <div className="flex items-center gap-2"><AntMark size={34} /><span className="text-[18px]"><Wordmark /></span></div>
        <div className="text-right">
          <p className="text-[16px] font-extrabold">MANIFEST</p>
          <p className="font-mono font-bold">{m.noManifest}</p>
          <Barcode value={m.noManifest} className="ml-auto mt-1 h-8 w-44" />
        </div>
      </div>
      <div className="my-3 grid grid-cols-4 gap-2">
        {[["Tanggal", tanggal(m.tanggal)], ["Rute", `${m.asal.nama} → ${m.tujuan.nama}`], ["Kendaraan", m.vehicle?.nopol ?? "-"], ["Driver", m.driver?.nama ?? "-"]].map(([k, v]) => (
          <div key={k}><p className="text-[9px] uppercase">{k}</p><p className="font-bold">{v}</p></div>
        ))}
      </div>
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-y border-black text-left">
            <th className="py-1 pr-2">No</th><th className="py-1 pr-2">No. AWB</th><th className="py-1 pr-2">Pengirim</th><th className="py-1 pr-2">Penerima</th>
            <th className="py-1 pr-2">Isi</th><th className="py-1 pr-2 text-right">Koli</th><th className="py-1 text-right">Kg</th>
          </tr>
        </thead>
        <tbody>
          {m.awb.map((a, i) => (
            <tr key={a.id} className="border-b border-black/30">
              <td className="py-1 pr-2">{i + 1}</td><td className="py-1 pr-2 font-mono">{a.noAwb}</td><td className="py-1 pr-2">{a.pengirimNama}</td>
              <td className="py-1 pr-2">{a.penerimaNama}</td><td className="py-1 pr-2">{a.isiBarang}</td>
              <td className="py-1 pr-2 text-right">{a.koli}</td><td className="py-1 text-right">{angka(a.beratTagih)}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-black font-bold">
            <td colSpan={5} className="py-1">TOTAL {m.awb.length} AWB</td>
            <td className="py-1 pr-2 text-right">{m.awb.reduce((s, a) => s + a.koli, 0)}</td>
            <td className="py-1 text-right">{angka(m.awb.reduce((s, a) => s + a.beratTagih, 0))}</td>
          </tr>
        </tbody>
      </table>
      <div className="mt-12 grid grid-cols-3 gap-6 text-center">
        {["Dibuat oleh", "Driver", "Diterima gudang tujuan"].map((s) => <div key={s}><p>{s}</p><div className="mt-14 border-t border-black" /></div>)}
      </div>
    </div>
  );
}
