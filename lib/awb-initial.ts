import "server-only";
import { prisma } from "@/lib/prisma";
import { isoDate } from "@/lib/format";
import { wilayahKab } from "@/lib/master/registry";
import type { AwbInitial } from "@/components/forms/AwbForm";
import type { Dimensi } from "@/lib/pricing";

const none = { id: null, label: "" };

/** Nilai awal form AWB baru: layanan & moda default (Reguler/DARAT kalau ada) */
export async function newAwbInitial(): Promise<{ initial: AwbInitial; pembagi: number }> {
  const [layanan, moda, pac] = await Promise.all([
    prisma.layanan.findFirst({ where: { aktif: true }, orderBy: { id: "asc" }, include: { moda: true } }),
    prisma.moda.findFirst({ where: { aktif: true }, orderBy: { id: "asc" } }),
    prisma.jenisKiriman.findFirst({ where: { aktif: true, nama: "PAC" } }),
  ]);
  const m = layanan?.moda ?? moda;
  return {
    pembagi: m?.pembagi ?? 4000,
    initial: {
      noAwb: "", tanggal: isoDate(), noDo: "", metodeBayar: "CASH",
      customer: none, pengirimNama: "", pengirimAlamat: "", pengirimTelp: "",
      consignee: none, penerimaNama: "", penerimaAlamat: "", penerimaTelp: "", penerimaPic: "",
      asal: none, tujuan: none,
      layanan: layanan ? { id: layanan.id, label: layanan.nama } : none,
      moda: m ? { id: m.id, label: m.nama, pembagi: m.pembagi } : none,
      jenisKiriman: pac ? { id: pac.id, label: pac.nama } : none,
      isiBarang: "", keterangan: "", koli: 1, beratAktual: 0, dimensi: [],
      hargaManual: false, hargaPerKg: 0, biayaKirim: 0, biayaHandling: 0, biayaPacking: 0, biayaAsuransi: 0, biayaLain: 0,
      diskonPersen: 0, ppnPersen: 0,
    },
  };
}

export async function editAwbInitial(id: number) {
  const a = await prisma.awb.findUnique({
    where: { id },
    include: { customer: true, consignee: true, asal: { include: { provinsi: true } }, tujuan: { include: { provinsi: true } }, layanan: true, moda: true, jenisKiriman: true, paymentItems: { where: { payment: { status: "AKTIF" } } } },
  });
  if (!a) return null;
  const kab = (k: typeof a.asal) => ({ id: k.id, label: `${wilayahKab(k)} — ${k.provinsi.nama}` });
  const initial: AwbInitial = {
    noAwb: a.noAwb, tanggal: isoDate(a.tanggal), noDo: a.noDo ?? "", metodeBayar: a.metodeBayar,
    customer: a.customer ? { id: a.customer.id, label: a.customer.nama } : none,
    pengirimNama: a.pengirimNama, pengirimAlamat: a.pengirimAlamat ?? "", pengirimTelp: a.pengirimTelp ?? "",
    consignee: a.consignee ? { id: a.consignee.id, label: a.consignee.nama } : none,
    penerimaNama: a.penerimaNama, penerimaAlamat: a.penerimaAlamat ?? "", penerimaTelp: a.penerimaTelp ?? "", penerimaPic: a.penerimaPic ?? "",
    asal: kab(a.asal), tujuan: kab(a.tujuan),
    layanan: a.layanan ? { id: a.layanan.id, label: a.layanan.nama } : none,
    moda: a.moda ? { id: a.moda.id, label: a.moda.nama, pembagi: a.moda.pembagi } : none,
    jenisKiriman: a.jenisKiriman ? { id: a.jenisKiriman.id, label: a.jenisKiriman.nama } : none,
    isiBarang: a.isiBarang ?? "", keterangan: a.keterangan ?? "", koli: a.koli, beratAktual: a.beratAktual,
    dimensi: (Array.isArray(a.dimensi) ? a.dimensi : []) as Dimensi[],
    hargaManual: a.hargaManual, hargaPerKg: a.hargaPerKg, biayaKirim: a.hargaManual ? a.biayaKirim : 0,
    biayaHandling: a.biayaHandling, biayaPacking: a.biayaPacking, biayaAsuransi: a.biayaAsuransi, biayaLain: a.biayaLain,
    diskonPersen: a.diskonPersen, ppnPersen: a.ppnPersen,
  };
  return { awb: a, initial, pembagi: a.moda?.pembagi ?? 4000 };
}
