"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { setFlash } from "@/lib/flash";
import { nextAwbNo } from "@/lib/numbering";
import { hitungBiaya, type Dimensi } from "@/lib/pricing";
import { str, strOrNull, toFloat, toIdOrNull, toInt, type ActionState } from "@/lib/utils";
import { wilayahKab } from "@/lib/master/registry";
import type { MetodeBayar } from "@/lib/generated/prisma/client";

const METODE: MetodeBayar[] = ["CASH", "TUNAI_TRANSFER", "KREDIT", "COD"];

export async function cariTarif(p: { customerId: number | null; layananId: number | null; modaId: number | null; asalId: number | null; tujuanId: number | null }) {
  await requireUser();
  if (!p.customerId || !p.layananId || !p.modaId || !p.asalId || !p.tujuanId) return null;
  const t = await prisma.customerPrice.findUnique({
    where: {
      customerId_layananId_modaId_asalId_tujuanId: {
        customerId: p.customerId, layananId: p.layananId, modaId: p.modaId, asalId: p.asalId, tujuanId: p.tujuanId,
      },
    },
  });
  return t ? { minKg: t.minKg, hargaPerKg: t.hargaPerKg, leadTime: t.leadTime } : null;
}

export async function detailCustomer(id: number) {
  await requireUser();
  const c = await prisma.customer.findUnique({ where: { id } });
  if (!c) return null;
  return { nama: c.nama, alamat: [c.alamat1, c.alamat2].filter(Boolean).join(", "), telp: c.telp ?? "" };
}

export async function detailConsignee(id: number) {
  await requireUser();
  const c = await prisma.consignee.findUnique({ where: { id }, include: { kabupaten: { include: { provinsi: true } }, kecamatan: true, kelurahan: true } });
  if (!c) return null;
  return {
    nama: c.nama,
    alamat: [c.alamat1, c.alamat2, c.kelurahan?.nama, c.kecamatan?.nama].filter(Boolean).join(", "),
    telp: c.telp ?? "",
    pic: c.pic ?? "",
    tujuan: c.kabupaten ? { id: c.kabupaten.id, label: `${wilayahKab(c.kabupaten)} — ${c.kabupaten.provinsi.nama}` } : null,
  };
}

function parseDimensi(raw: string): Dimensi[] {
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .slice(0, 200)
      .map((d) => ({ p: Math.max(0, Number(d.p) || 0), l: Math.max(0, Number(d.l) || 0), t: Math.max(0, Number(d.t) || 0) }))
      .filter((d) => d.p > 0 && d.l > 0 && d.t > 0);
  } catch {
    return [];
  }
}

export async function saveAwb(id: number | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const g = (k: string) => formData.get(k);

  const manualNo = g("noManual") === "on";
  const input = {
    noAwb: str(g("noAwb")).toUpperCase(),
    tanggal: str(g("tanggal")),
    noDo: strOrNull(g("noDo")),
    metodeBayar: str(g("metodeBayar")) as MetodeBayar,
    customerId: toIdOrNull(g("customerId")),
    pengirimNama: str(g("pengirimNama")),
    pengirimAlamat: strOrNull(g("pengirimAlamat")),
    pengirimTelp: strOrNull(g("pengirimTelp")),
    consigneeId: toIdOrNull(g("consigneeId")),
    penerimaNama: str(g("penerimaNama")),
    penerimaAlamat: strOrNull(g("penerimaAlamat")),
    penerimaTelp: strOrNull(g("penerimaTelp")),
    penerimaPic: strOrNull(g("penerimaPic")),
    asalId: toIdOrNull(g("asalId")),
    tujuanId: toIdOrNull(g("tujuanId")),
    layananId: toIdOrNull(g("layananId")),
    modaId: toIdOrNull(g("modaId")),
    jenisKirimanId: toIdOrNull(g("jenisKirimanId")),
    isiBarang: strOrNull(g("isiBarang")),
    keterangan: strOrNull(g("keterangan")),
    koli: Math.max(1, toInt(g("koli"))),
    beratAktual: Math.max(0, toFloat(g("beratAktual"))),
    dimensi: parseDimensi(str(g("dimensi"))),
    hargaManual: g("hargaManual") === "on",
    biayaKirimManual: toInt(g("biayaKirimManual")),
    hargaPerKgManual: toInt(g("hargaPerKg")),
    biayaHandling: Math.max(0, toInt(g("biayaHandling"))),
    biayaPacking: Math.max(0, toInt(g("biayaPacking"))),
    biayaAsuransi: Math.max(0, toInt(g("biayaAsuransi"))),
    biayaLain: Math.max(0, toInt(g("biayaLain"))),
    diskonPersen: Math.min(100, Math.max(0, toFloat(g("diskonPersen")))),
    ppnPersen: Math.min(100, Math.max(0, toFloat(g("ppnPersen")))),
  };

  const fe: Record<string, string> = {};
  if (manualNo && !/^[A-Z0-9-]{4,30}$/.test(input.noAwb)) fe.noAwb = "Isi nomor resi (huruf/angka, 4–30 karakter)";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.tanggal)) fe.tanggal = "Tanggal tidak valid";
  if (!METODE.includes(input.metodeBayar)) fe.metodeBayar = "Pilih metode bayar";
  if (!input.pengirimNama) fe.pengirimNama = "Wajib diisi";
  if (!input.penerimaNama) fe.penerimaNama = "Wajib diisi";
  if (!input.asalId) fe.asalId = "Pilih kota asal";
  if (!input.tujuanId) fe.tujuanId = "Pilih kota tujuan";
  if (input.koli > 9999) fe.koli = "Terlalu besar";
  if (Object.keys(fe).length) return { ok: false, message: "Ada isian yang belum benar.", fieldErrors: fe };

  // Hitung ulang biaya DI SERVER — angka dari browser hanya pratinjau.
  const [tarif, moda] = await Promise.all([
    cariTarif({ customerId: input.customerId, layananId: input.layananId, modaId: input.modaId, asalId: input.asalId, tujuanId: input.tujuanId }),
    input.modaId ? prisma.moda.findUnique({ where: { id: input.modaId } }) : null,
  ]);
  const hargaPerKg = input.hargaManual ? input.hargaPerKgManual : tarif?.hargaPerKg ?? input.hargaPerKgManual;
  const hasil = hitungBiaya({
    beratAktual: input.beratAktual,
    dimensi: input.dimensi,
    pembagi: moda?.pembagi ?? 4000,
    minKg: tarif?.minKg ?? 0,
    hargaPerKg,
    biayaHandling: input.biayaHandling,
    biayaPacking: input.biayaPacking,
    biayaAsuransi: input.biayaAsuransi,
    biayaLain: input.biayaLain,
    diskonPersen: input.diskonPersen,
    ppnPersen: input.ppnPersen,
    biayaKirimManual: input.hargaManual && input.biayaKirimManual > 0 ? input.biayaKirimManual : null,
  });

  // Jam ikut waktu simpan (supaya urutan dalam satu hari tetap benar)
  const jamJakarta = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date());
  const tanggal = new Date(`${input.tanggal}T${jamJakarta}+07:00`);

  const data = {
    noDo: input.noDo,
    tanggal,
    metodeBayar: input.metodeBayar,
    asalId: input.asalId!,
    tujuanId: input.tujuanId!,
    layananId: input.layananId,
    modaId: input.modaId,
    jenisKirimanId: input.jenisKirimanId,
    isiBarang: input.isiBarang,
    keterangan: input.keterangan,
    customerId: input.customerId,
    pengirimNama: input.pengirimNama,
    pengirimAlamat: input.pengirimAlamat,
    pengirimTelp: input.pengirimTelp,
    consigneeId: input.consigneeId,
    penerimaNama: input.penerimaNama,
    penerimaAlamat: input.penerimaAlamat,
    penerimaTelp: input.penerimaTelp,
    penerimaPic: input.penerimaPic,
    koli: input.koli,
    dimensi: input.dimensi,
    beratAktual: input.beratAktual,
    beratVolume: hasil.beratVolume,
    beratTagih: hasil.beratTagih,
    hargaPerKg,
    biayaKirim: hasil.biayaKirim,
    biayaHandling: input.biayaHandling,
    biayaPacking: input.biayaPacking,
    biayaAsuransi: input.biayaAsuransi,
    biayaLain: input.biayaLain,
    diskonPersen: input.diskonPersen,
    ppnPersen: input.ppnPersen,
    grandTotal: hasil.grandTotal,
    hargaManual: input.hargaManual,
  };

  let savedId: number;
  try {
    if (id) {
      const cur = await prisma.awb.findUnique({ where: { id }, include: { paymentItems: { where: { payment: { status: "AKTIF" } } } } });
      if (!cur) return { ok: false, message: "AWB tidak ditemukan." };
      if (cur.status !== "ENTRY") return { ok: false, message: "AWB yang sudah masuk manifest tidak bisa diubah. Keluarkan dari manifest dulu." };
      if (cur.paymentItems.length) return { ok: false, message: "AWB ini sudah dibayar. Batalkan payment-nya dulu kalau mau mengubah biaya." };
      await prisma.awb.update({ where: { id }, data: { ...data, ...(manualNo && input.noAwb !== cur.noAwb ? { noAwb: input.noAwb } : {}) } });
      savedId = id;
    } else {
      // Nomor resi & simpan dalam SATU transaksi: kalau simpan gagal, nomor tidak "terpakai".
      const created = await prisma.$transaction(async (tx) => {
        const noAwb = manualNo ? input.noAwb : await nextAwbNo(tx, tanggal);
        return tx.awb.create({ data: { ...data, noAwb, createdById: user.id } });
      });
      savedId = created.id;
    }
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      return { ok: false, message: "Nomor AWB ini sudah dipakai resi lain.", fieldErrors: { noAwb: "Nomor sudah dipakai" } };
    }
    console.error(err);
    return { ok: false, message: "Gagal menyimpan ke database — data BELUM tersimpan. Cek koneksi lalu klik simpan lagi." };
  }

  revalidatePath("/transaksi/awb");
  revalidatePath("/dashboard");
  await setFlash(id ? "AWB diperbarui." : "AWB tersimpan.");
  redirect(`/transaksi/awb/${savedId}${id ? "" : "?baru=1"}`);
}

export async function batalAwb(id: number, formData: FormData) {
  const user = await requireUser();
  const alasan = str(formData.get("alasan"));
  const awb = await prisma.awb.findUnique({ where: { id }, include: { paymentItems: { where: { payment: { status: "AKTIF" } } } } });
  if (!awb) return;
  let msg = "";
  if (!alasan) msg = "Isi alasan pembatalan.";
  else if (awb.status !== "ENTRY") msg = "Hanya AWB berstatus Entry yang bisa dibatalkan. Keluarkan dari manifest dulu.";
  else if (awb.paymentItems.length) msg = "AWB sudah dibayar — batalkan payment-nya dulu.";
  else if (user.role !== "ADMIN" && awb.createdById !== user.id) msg = "Hanya admin atau pembuat AWB yang bisa membatalkan.";
  if (msg) {
    await setFlash(msg, "error");
  } else {
    await prisma.awb.update({ where: { id }, data: { status: "BATAL", batalAlasan: alasan } });
    await setFlash(`AWB ${awb.noAwb} dibatalkan.`);
  }
  revalidatePath(`/transaksi/awb/${id}`);
  redirect(`/transaksi/awb/${id}`);
}

export async function tandaiTerkirim(id: number, formData: FormData) {
  await requireUser();
  const diterimaOleh = str(formData.get("diterimaOleh"));
  const awb = await prisma.awb.findUnique({ where: { id } });
  if (!awb) return;
  if (!diterimaOleh) await setFlash("Isi nama penerima barang.", "error");
  else if (awb.status !== "TIBA") await setFlash("AWB harus berstatus Tiba di tujuan dulu.", "error");
  else {
    await prisma.awb.update({ where: { id }, data: { status: "TERKIRIM", diterimaOleh, diterimaAt: new Date() } });
    await setFlash(`AWB ${awb.noAwb} ditandai terkirim.`);
  }
  revalidatePath(`/transaksi/awb/${id}`);
  redirect(`/transaksi/awb/${id}`);
}
