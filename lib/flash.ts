import "server-only";
import { cookies } from "next/headers";

/** Pesan sukses/gagal sekali tampil setelah redirect (toast). */
export async function setFlash(message: string, type: "success" | "error" = "success") {
  (await cookies()).set("ant_flash", JSON.stringify({ message, type, id: Date.now() }), {
    path: "/",
    maxAge: 15,
    sameSite: "lax",
  });
}
