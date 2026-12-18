"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/auth";
import { setFlash } from "@/lib/flash";
import { ENTITIES, getEntity, type EntityDef } from "./registry";
import type { Option } from "./types";
import type { ActionState } from "@/lib/utils";

/** Filter induk tambahan yang dipakai di luar form master (mis. form AWB: consignee milik customer) */
const EXTRA_PARENTS: Record<string, string[]> = { consignee: ["customerId"] };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const delegate = (e: EntityDef) => (prisma as any)[e.model];

/**
 * Opsi dropdown relasi — dicari di SERVER dan dibatasi 30 hasil, jadi aman
 * walau tabel kelurahan berisi puluhan ribu baris.
 */
export async function searchOptions(
  entityKey: string,
  q: string,
  parent?: { field: string; value: number | null },
  ids?: number[],
): Promise<Option[]> {
  await requireUser();
  const e = getEntity(entityKey);
  if (!e) return [];
  if (parent && !parent.value) return [];
  // Field induk hanya boleh yang memang dideklarasikan di registry (bukan bebas dari browser)
  if (parent && !(EXTRA_PARENTS[entityKey] ?? []).includes(parent.field) && !ENTITIES.some((x) => x.fields.some((f) => f.relation === entityKey && f.parentField === parent.field))) return [];
  const where: Record<string, unknown> = { ...(e.where ?? {}) };
  if (ids?.length) {
    where.id = { in: ids };
  } else {
    if ("aktif" in fieldNames(e)) where.aktif = true;
    if (parent) where[parent.field] = parent.value;
    const s = q.trim();
    if (s) where.OR = e.search.map((f) => ({ [f]: { contains: s, mode: "insensitive" } }));
  }
  const rows = await delegate(e).findMany({
    where,
    include: e.optionInclude,
    orderBy: e.orderBy,
    take: 30,
  });
  return rows.map((r: { id: number }) => ({ id: r.id, label: e.optionLabel(r), meta: e.optionMeta?.(r) }));
}

function fieldNames(e: EntityDef) {
  return Object.fromEntries(e.fields.map((f) => [f.name, f]));
}

function parseForm(e: EntityDef, formData: FormData) {
  const data: Record<string, unknown> = {};
  const errors: Record<string, string> = {};
  for (const f of e.fields) {
    const raw = formData.get(f.name);
    const s = raw == null ? "" : String(raw).trim();
    switch (f.type) {
      case "bool":
        data[f.name] = s === "on" || s === "true";
        break;
      case "int": {
        if (!s) { data[f.name] = null; break; }
        const n = parseInt(s.replace(/\D/g, ""), 10);
        if (!Number.isFinite(n)) errors[f.name] = "Harus angka";
        data[f.name] = n;
        break;
      }
      case "float": {
        if (!s) { data[f.name] = null; break; }
        const n = parseFloat(s.replace(",", "."));
        if (!Number.isFinite(n)) errors[f.name] = "Harus angka";
        data[f.name] = n;
        break;
      }
      case "relation": {
        const n = parseInt(s, 10);
        data[f.name] = Number.isFinite(n) && n > 0 ? n : null;
        break;
      }
      case "email":
        if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) errors[f.name] = "Format email tidak valid";
        data[f.name] = s || null;
        break;
      case "select":
        if (s && f.options && !f.options.some((o) => o.value === s)) errors[f.name] = "Pilihan tidak valid";
        data[f.name] = s || null;
        break;
      default:
        if (s.length > 500) errors[f.name] = "Terlalu panjang";
        data[f.name] = s || null;
    }
    if (f.required && (data[f.name] == null || data[f.name] === "")) errors[f.name] = "Wajib diisi";
  }
  return { data, errors };
}

function friendlyError(err: unknown): string {
  const code = (err as { code?: string })?.code;
  if (code === "P2002") return "Data dengan nilai yang sama sudah ada (mis. nomor polisi / kode kembar).";
  if (code === "P2003") return "Data ini masih dipakai di tempat lain. Nonaktifkan saja, jangan dihapus.";
  if (code === "P2025") return "Data tidak ditemukan — mungkin sudah dihapus orang lain.";
  console.error(err);
  return "Gagal menyimpan ke database. Coba lagi; kalau terus gagal, cek koneksi internet.";
}

export async function saveMaster(entityKey: string, id: number | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const e = getEntity(entityKey);
  if (!e) return { ok: false, message: "Menu tidak dikenal" };
  const { data, errors } = parseForm(e, formData);
  if (Object.keys(errors).length) return { ok: false, message: "Periksa lagi isian yang ditandai.", fieldErrors: errors };

  try {
    if (id) {
      await delegate(e).update({ where: { id, ...(e.where ?? {}) }, data });
    } else {
      await delegate(e).create({ data: { ...data, ...(e.where ?? {}) } });
    }
  } catch (err) {
    return { ok: false, message: friendlyError(err) };
  }
  revalidatePath(`/master/${e.key}`);
  await setFlash(id ? `${e.singular} diperbarui.` : `${e.singular} ditambahkan.`);
  redirect(`/master/${e.key}`);
}

export async function deleteMaster(entityKey: string, id: number): Promise<void> {
  await requireAdmin();
  const e = getEntity(entityKey);
  if (!e) return;
  try {
    await delegate(e).delete({ where: { id, ...(e.where ?? {}) } });
    await setFlash(`${e.singular} dihapus.`);
  } catch (err) {
    await setFlash(friendlyError(err), "error");
    redirect(`/master/${e.key}/${id}`);
  }
  revalidatePath(`/master/${e.key}`);
  redirect(`/master/${e.key}`);
}
