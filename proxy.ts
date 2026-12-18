import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, signSession, verifySession, sessionCookieOptions } from "@/lib/session";

/**
 * Pemeriksaan CEPAT di depan semua halaman: kalau tidak ada sesi yang sah,
 * lempar ke /login. Sesi yang sah diperpanjang tiap ada request (idle timeout).
 *
 * Ini bukan satu-satunya pengaman — setiap halaman & server action tetap
 * memanggil requireUser() (lib/auth.ts) yang juga cek user masih aktif di DB.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);

  if (pathname === "/login") {
    if (session) return NextResponse.redirect(new URL("/dashboard", req.url));
    return NextResponse.next();
  }

  if (!session) {
    const url = new URL("/login", req.url);
    if (pathname !== "/" && pathname !== "/dashboard") url.searchParams.set("next", pathname);
    const res = NextResponse.redirect(url);
    if (token) res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  const res = NextResponse.next();
  res.cookies.set(SESSION_COOKIE, await signSession(session), sessionCookieOptions);
  return res;
}

export const config = {
  // Semua route kecuali file statis Next & aset di /public
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|brand/).*)"],
};
