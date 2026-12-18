"use server";

import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";
import { str, type ActionState } from "@/lib/utils";

// Rem sederhana untuk tebak-tebakan password: maks 8 percobaan gagal per
// username per 10 menit (disimpan di memori server — cukup untuk app internal).
const failures = new Map<string, { count: number; until: number }>();
const WINDOW_MS = 10 * 60 * 1000;

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const username = str(formData.get("username")).toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = str(formData.get("next"));
  if (!username || !password) return { ok: false, message: "Isi username dan password." };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  const key = `${username}|${ip}`;
  const f = failures.get(key);
  if (f && f.count >= 8 && f.until > Date.now()) {
    return { ok: false, message: "Terlalu banyak percobaan gagal. Coba lagi 10 menit lagi." };
  }

  const user = await prisma.user.findUnique({ where: { username } });
  // bcrypt.compare tetap dijalankan walau user tidak ada, supaya waktu respons sama
  const valid = await bcrypt.compare(password, user?.passwordHash ?? "$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva");
  if (!user || !valid || !user.aktif) {
    const cur = failures.get(key);
    failures.set(key, { count: (cur && cur.until > Date.now() ? cur.count : 0) + 1, until: Date.now() + WINDOW_MS });
    return { ok: false, message: user && !user.aktif && valid ? "Akun ini dinonaktifkan. Hubungi admin." : "Username atau password salah." };
  }

  failures.delete(key);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  (await cookies()).set(
    SESSION_COOKIE,
    await signSession({ uid: user.id, role: user.role, nama: user.nama }),
    sessionCookieOptions,
  );
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
