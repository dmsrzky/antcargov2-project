"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { setFlash } from "@/lib/flash";
import { nextManifestNo } from "@/lib/numbering";
import { str, strOrNull, toIdOrNull, type ActionState } from "@/lib/utils";

export type KandidatAwb = {
  id: number;
  noAwb: string;
  tanggal: string;
  pengirim: string;
  penerima: string;
  koli: number;
  berat: number;
  tujuan: string;
};

/** AWB yang siap dimanifest: status Entry, belum di manifest mana pun, rute cocok */
export async function kandidatAwb(asalId: number, tujuanId: number | null): Promise<KandidatAwb[]> {
  await requireUser();
  const rows = await prisma.awb.findMany({
    where: { status: "ENTRY", manifestId: null, asalId, ...(tujuanId ? { tujuanId } : {}) },
    include: { tujuan: true },
    orderBy: [{ tanggal: "asc" }],
    take: 300,
  });
  return rows.map((a) => ({
    id: a.id, noAwb: a.noAwb, tanggal: a.tanggal.toISOString(), pengirim: a.pengirimNama, penerima: a.penerimaNama,
    koli: a.koli, berat: a.beratTagih, tujuan: a.tujuan.nama,
  }));
}

function ids(formData: FormData) {
  return formData.getAll("awbId").map((v) => parseInt(String(v), 10)).filter((n) => Number.isFinite(n) && n > 0);
}

class Conflict extends Error {}

export async function createManifest(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const asalId = toIdOrNull(formData.get("asalId"));
  const tujuanId = toIdOrNull(formData.get("tujuanId"));
  const awbIds = ids(formData);
  const tgl = str(formData.get("tanggal"));
  const fe: Record<string, string> = {};
  if (!asalId) fe.asalId = "Pilih kota asal";
  if (!tujuanId) fe.tujuanId = "Pilih kota tujuan";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl)) fe.tanggal = "Tanggal tidak valid";
  if (Object.keys(fe).length) return { ok: false, message: "Lengkapi data manifest.", fieldErrors: fe };
  if (awbIds.length === 0) return { ok: false, message: "Centang minimal satu AWB." };

  let manifestId: number;
  try {
    manifestId = await prisma.$transaction(async (tx) => {
      const tanggal = new Date(`${tgl}T12:00:00+07:00`);
      const m = await tx.manifest.create({
        data: {
          noManifest: await nextManifestNo(tx, tanggal), tanggal, asalId: asalId!, tujuanId: tujuanId!,
          modaId: toIdOrNull(formData.get("modaId")), vehicleId: toIdOrNull(formData.get("vehicleId")),
          driverId: toIdOrNull(formData.get("driverId")), keterangan: strOrNull(formData.get("keterangan")),
          createdById: user.id,
        },
      });
      // Hanya AWB yang MASIH Entry & belum dimanifest yang diambil — kalau ada
      // yang keburu diambil manifest lain, seluruh transaksi dibatalkan.
      const res = await tx.awb.updateMany({
        where: { id: { in: awbIds }, status: "ENTRY", manifestId: null },
        data: { manifestId: m.id, status: "MANIFEST" },
      });
      if (res.count !== awbIds.length) throw new Conflict();
      return m.id;
    });
  } catch (err) {
    if (err instanceof Conflict) return { ok: false, message: "Sebagian AWB sudah masuk manifest lain barusan. Muat ulang halaman dan pilih lagi." };
    console.error(err);
    return { ok: false, message: "Gagal menyimpan manifest. Coba lagi." };
  }
  revalidatePath("/manifest");
  await setFlash(`Manifest dibuat dengan ${awbIds.length} AWB.`);
  redirect(`/manifest/${manifestId}`);
}

export async function addToManifest(manifestId: number, formData: FormData) {
  await requireUser();
  const awbIds = ids(formData);
  const m = await prisma.manifest.findUnique({ where: { id: manifestId } });
  if (!m || m.status !== "DISIAPKAN") {
    await setFlash("Manifest yang sudah berangkat tidak bisa ditambah.", "error");
  } else if (awbIds.length) {
    const res = await prisma.awb.updateMany({
      where: { id: { in: awbIds }, status: "ENTRY", manifestId: null, asalId: m.asalId },
      data: { manifestId, status: "MANIFEST" },
    });
    await setFlash(`${res.count} AWB ditambahkan.`);
  }
  revalidatePath(`/manifest/${manifestId}`);
  redirect(`/manifest/${manifestId}`);
}

export async function removeFromManifest(manifestId: number, awbId: number) {
  await requireUser();
  const m = await prisma.manifest.findUnique({ where: { id: manifestId } });
  if (!m || m.status !== "DISIAPKAN") {
    await setFlash("AWB hanya bisa dikeluarkan sebelum manifest berangkat.", "error");
  } else {
    await prisma.awb.updateMany({ where: { id: awbId, manifestId }, data: { manifestId: null, status: "ENTRY" } });
    await setFlash("AWB dikeluarkan dari manifest.");
  }
  revalidatePath(`/manifest/${manifestId}`);
  redirect(`/manifest/${manifestId}`);
}

export async function updateManifestStatus(manifestId: number, to: "BERANGKAT" | "TIBA") {
  await requireUser();
  const from = to === "BERANGKAT" ? "DISIAPKAN" : "BERANGKAT";
  const awbFrom = to === "BERANGKAT" ? "MANIFEST" : "BERANGKAT";
  const ok = await prisma.$transaction(async (tx) => {
    const m = await tx.manifest.updateMany({
      where: { id: manifestId, status: from, ...(to === "BERANGKAT" ? { awb: { some: {} } } : {}) },
      data: { status: to, ...(to === "BERANGKAT" ? { berangkatAt: new Date() } : { tibaAt: new Date() }) },
    });
    if (m.count === 0) return false;
    await tx.awb.updateMany({ where: { manifestId, status: awbFrom }, data: { status: to } });
    return true;
  });
  await setFlash(
    ok ? (to === "BERANGKAT" ? "Manifest diberangkatkan. Semua AWB berstatus dalam perjalanan." : "Manifest tiba. Semua AWB berstatus tiba di tujuan.")
       : "Status manifest sudah berubah (atau manifest masih kosong). Muat ulang halaman.",
    ok ? "success" : "error",
  );
  revalidatePath(`/manifest/${manifestId}`);
  redirect(`/manifest/${manifestId}`);
}

export async function deleteManifest(manifestId: number) {
  await requireUser();
  const done = await prisma.$transaction(async (tx) => {
    const m = await tx.manifest.findUnique({ where: { id: manifestId } });
    if (!m || m.status !== "DISIAPKAN") return false;
    await tx.awb.updateMany({ where: { manifestId }, data: { manifestId: null, status: "ENTRY" } });
    await tx.manifest.delete({ where: { id: manifestId } });
    return true;
  });
  if (!done) {
    await setFlash("Manifest yang sudah berangkat tidak bisa dihapus.", "error");
    redirect(`/manifest/${manifestId}`);
  }
  await setFlash("Manifest dihapus. AWB di dalamnya kembali ke status Entry.");
  revalidatePath("/manifest");
  redirect("/manifest");
}
