"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { setFlash } from "@/lib/flash";
import { toFloat, toIdOrNull, toInt, strOrNull, type ActionState } from "@/lib/utils";

export async function saveTarif(customerId: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const data = {
    layananId: toIdOrNull(formData.get("layananId")),
    modaId: toIdOrNull(formData.get("modaId")),
    asalId: toIdOrNull(formData.get("asalId")),
    tujuanId: toIdOrNull(formData.get("tujuanId")),
    minKg: toFloat(formData.get("minKg")),
    hargaPerKg: toInt(formData.get("hargaPerKg")),
    leadTime: strOrNull(formData.get("leadTime")),
  };
  const fieldErrors: Record<string, string> = {};
  if (!data.layananId) fieldErrors.layananId = "Wajib";
  if (!data.modaId) fieldErrors.modaId = "Wajib";
  if (!data.asalId) fieldErrors.asalId = "Wajib";
  if (!data.tujuanId) fieldErrors.tujuanId = "Wajib";
  if (data.hargaPerKg <= 0) fieldErrors.hargaPerKg = "Harus lebih dari 0";
  if (Object.keys(fieldErrors).length) return { ok: false, message: "Lengkapi isian tarif.", fieldErrors };

  const key = { customerId, layananId: data.layananId!, modaId: data.modaId!, asalId: data.asalId!, tujuanId: data.tujuanId! };
  // Rute + layanan + moda yang sama = update harga, bukan baris baru
  await prisma.customerPrice.upsert({
    where: { customerId_layananId_modaId_asalId_tujuanId: key },
    create: { ...key, minKg: data.minKg, hargaPerKg: data.hargaPerKg, leadTime: data.leadTime },
    update: { minKg: data.minKg, hargaPerKg: data.hargaPerKg, leadTime: data.leadTime },
  });
  revalidatePath(`/master/customer/${customerId}/tarif`);
  return { ok: true, message: "Tarif disimpan." };
}

export async function deleteTarif(customerId: number, tarifId: number) {
  await requireUser();
  await prisma.customerPrice.deleteMany({ where: { id: tarifId, customerId } });
  await setFlash("Tarif dihapus.");
  revalidatePath(`/master/customer/${customerId}/tarif`);
}
