"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/auth";
import { setFlash } from "@/lib/flash";
import { str, strOrNull, type ActionState } from "@/lib/utils";

const MIN_PASS = 8;

export async function saveUser(id: number | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const username = str(formData.get("username")).toLowerCase();
  const nama = str(formData.get("nama"));
  const role = str(formData.get("role")) === "ADMIN" ? "ADMIN" : "OPERATOR";
  const cabang = strOrNull(formData.get("cabang"));
  const aktif = formData.get("aktif") === "on";
  const password = String(formData.get("password") ?? "");

  const fe: Record<string, string> = {};
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) fe.username = "3–30 karakter: huruf kecil, angka, titik, minus";
  if (!nama) fe.nama = "Wajib diisi";
  if ((!id || password) && password.length < MIN_PASS) fe.password = `Minimal ${MIN_PASS} karakter`;
  if (Object.keys(fe).length) return { ok: false, message: "Periksa isian.", fieldErrors: fe };

  if (id === admin.id && (!aktif || role !== "ADMIN")) {
    return { ok: false, message: "Kamu tidak bisa menonaktifkan atau menurunkan peran akunmu sendiri." };
  }

  try {
    const data = { username, nama, role, cabang, aktif, ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}) } as const;
    if (id) await prisma.user.update({ where: { id }, data });
    else await prisma.user.create({ data: { ...data, passwordHash: await bcrypt.hash(password, 10) } });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") return { ok: false, message: "Username sudah dipakai.", fieldErrors: { username: "Sudah dipakai" } };
    console.error(err);
    return { ok: false, message: "Gagal menyimpan." };
  }
  revalidatePath("/pengaturan/pengguna");
  await setFlash(id ? "Pengguna diperbarui." : "Pengguna ditambahkan.");
  redirect("/pengaturan/pengguna");
}

export async function changeOwnPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireUser();
  const lama = String(formData.get("lama") ?? "");
  const baru = String(formData.get("baru") ?? "");
  const ulang = String(formData.get("ulang") ?? "");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(lama, user.passwordHash))) return { ok: false, fieldErrors: { lama: "Password lama salah" }, message: "Password lama salah." };
  if (baru.length < MIN_PASS) return { ok: false, fieldErrors: { baru: `Minimal ${MIN_PASS} karakter` }, message: "Password baru terlalu pendek." };
  if (baru !== ulang) return { ok: false, fieldErrors: { ulang: "Tidak sama" }, message: "Ulangi password baru dengan benar." };
  await prisma.user.update({ where: { id: me.id }, data: { passwordHash: await bcrypt.hash(baru, 10) } });
  return { ok: true, message: "Password diganti." };
}
