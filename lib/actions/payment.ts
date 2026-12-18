"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/auth";
import { setFlash } from "@/lib/flash";
import { nextPaymentNo } from "@/lib/numbering";
import { str, strOrNull, toIdOrNull, type ActionState } from "@/lib/utils";
import type { MetodeBayar } from "@/lib/generated/prisma/client";

export type Tagihan = { id: number; noAwb: string; tanggal: string; penerima: string; rute: string; total: number; sisa: number; metode: MetodeBayar };

/** AWB yang masih punya sisa tagihan (bukan Batal) */
export async function tagihanTerbuka(p: { customerId?: number | null; awbId?: number | null; q?: string }): Promise<Tagihan[]> {
  await requireUser();
  const q = p.q?.trim();
  if (!p.customerId && !p.awbId && !q) return [];
  const rows = await prisma.awb.findMany({
    where: {
      status: { not: "BATAL" },
      ...(p.awbId ? { id: p.awbId } : {}),
      ...(p.customerId ? { customerId: p.customerId } : {}),
      ...(q ? { OR: [{ noAwb: { contains: q } }, { pengirimNama: { contains: q, mode: "insensitive" } }] } : {}),
    },
    include: { asal: true, tujuan: true, paymentItems: { where: { payment: { status: "AKTIF" } }, select: { jumlah: true } } },
    orderBy: { tanggal: "asc" },
    take: 300,
  });
  return rows
    .map((a) => ({
      id: a.id, noAwb: a.noAwb, tanggal: a.tanggal.toISOString(), penerima: a.penerimaNama, rute: `${a.asal.nama} → ${a.tujuan.nama}`,
      total: a.grandTotal, sisa: a.grandTotal - a.paymentItems.reduce((s, i) => s + i.jumlah, 0), metode: a.metodeBayar,
    }))
    .filter((t) => t.sisa > 0);
}

class Changed extends Error {}

export async function createPayment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const metode = str(formData.get("metode")) as MetodeBayar;
  const tgl = str(formData.get("tanggal"));
  const awbIds = formData.getAll("awbId").map((v) => parseInt(String(v), 10)).filter((n) => n > 0);
  const fe: Record<string, string> = {};
  if (!["CASH", "TUNAI_TRANSFER", "KREDIT", "COD"].includes(metode)) fe.metode = "Pilih metode";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl)) fe.tanggal = "Tanggal tidak valid";
  if (Object.keys(fe).length) return { ok: false, message: "Lengkapi data pembayaran.", fieldErrors: fe };
  if (!awbIds.length) return { ok: false, message: "Centang minimal satu AWB yang dibayar." };

  let paymentId: number;
  try {
    paymentId = await prisma.$transaction(async (tx) => {
      // Kunci baris AWB supaya dua kasir tidak bisa membayar AWB yang sama bersamaan
      await tx.$queryRaw`SELECT id FROM awb WHERE id = ANY(${awbIds}::int[]) FOR UPDATE`;
      const awbs = await tx.awb.findMany({
        where: { id: { in: awbIds }, status: { not: "BATAL" } },
        include: { paymentItems: { where: { payment: { status: "AKTIF" } }, select: { jumlah: true } } },
      });
      const items = awbs
        .map((a) => ({ awbId: a.id, customerId: a.customerId, jumlah: a.grandTotal - a.paymentItems.reduce((s, i) => s + i.jumlah, 0) }))
        .filter((i) => i.jumlah > 0);
      if (items.length !== awbIds.length) throw new Changed();
      const custIds = new Set(items.map((i) => i.customerId));
      const tanggal = new Date(`${tgl}T12:00:00+07:00`);
      const p = await tx.payment.create({
        data: {
          noPayment: await nextPaymentNo(tx, tanggal), tanggal, metode,
          customerId: custIds.size === 1 ? [...custIds][0] : toIdOrNull(formData.get("customerId")),
          jumlah: items.reduce((s, i) => s + i.jumlah, 0),
          bankNama: strOrNull(formData.get("bankNama")), noReferensi: strOrNull(formData.get("noReferensi")),
          keterangan: strOrNull(formData.get("keterangan")), createdById: user.id,
          items: { create: items.map(({ awbId, jumlah }) => ({ awbId, jumlah })) },
        },
      });
      return p.id;
    });
  } catch (err) {
    if (err instanceof Changed) return { ok: false, message: "Sebagian AWB barusan sudah dibayar / dibatalkan orang lain. Muat ulang dan pilih lagi." };
    console.error(err);
    return { ok: false, message: "Gagal menyimpan pembayaran — BELUM tersimpan. Coba lagi." };
  }
  revalidatePath("/pembayaran");
  revalidatePath("/dashboard");
  await setFlash("Pembayaran tersimpan.");
  redirect(`/pembayaran/${paymentId}`);
}

export async function batalPayment(id: number, formData: FormData) {
  const user = await requireAdmin();
  const alasan = str(formData.get("alasan"));
  if (!alasan) {
    await setFlash("Isi alasan pembatalan.", "error");
  } else {
    const res = await prisma.payment.updateMany({
      where: { id, status: "AKTIF" },
      data: { status: "BATAL", batalAlasan: alasan, batalAt: new Date(), batalById: user.id },
    });
    await setFlash(res.count ? "Pembayaran dibatalkan. AWB terkait kembali berstatus belum bayar." : "Pembayaran ini sudah dibatalkan sebelumnya.", res.count ? "success" : "error");
  }
  revalidatePath(`/pembayaran/${id}`);
  redirect(`/pembayaran/${id}`);
}
