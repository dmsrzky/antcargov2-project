import { SignJWT, jwtVerify } from "jose";

/**
 * Sesi login = JWT yang DITANDATANGANI dengan SESSION_SECRET, disimpan di
 * cookie httpOnly. Beda dengan versi lama (cookie "demo-session" yang cuma
 * dicek ada/tidak): cookie palsu tidak akan lolos karena tanda tangannya
 * tidak cocok.
 *
 * File ini dipakai proxy.ts DAN server, jadi tidak boleh import Prisma.
 */
export const SESSION_COOKIE = "ant_session";

/** Logout otomatis kalau tidak ada aktivitas selama ini. Ubah di sini saja. */
export const IDLE_TIMEOUT_SECONDS = 60 * 60; // 60 menit

export type SessionPayload = {
  uid: number;
  role: "ADMIN" | "OPERATOR";
  nama: string;
};

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET belum diisi (minimal 32 karakter acak)");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${IDLE_TIMEOUT_SECONDS}s`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.uid !== "number") return null;
    return { uid: payload.uid, role: payload.role as SessionPayload["role"], nama: String(payload.nama ?? "") };
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: IDLE_TIMEOUT_SECONDS,
};
