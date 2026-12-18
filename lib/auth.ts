import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export type CurrentUser = {
  id: number;
  username: string;
  nama: string;
  role: "ADMIN" | "OPERATOR";
  cabang: string | null;
};

/**
 * Pemeriksaan login yang SEBENARNYA. proxy.ts cuma cek cepat (redirect ke
 * /login); di sini tanda tangan sesi dicek DAN user dicek masih aktif di
 * database — jadi kalau admin menonaktifkan seseorang, aksesnya langsung putus.
 *
 * WAJIB dipanggil di awal setiap halaman dan setiap server action.
 * `cache` = dalam satu request, DB cuma ditanya sekali walau dipanggil berkali-kali.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.uid },
    select: { id: true, username: true, nama: true, role: true, cabang: true, aktif: true },
  });
  if (!user || !user.aktif) return null;
  return { id: user.id, username: user.username, nama: user.nama, role: user.role, cabang: user.cabang };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard?forbidden=1");
  return user;
}
