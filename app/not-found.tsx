import Link from "next/link";
import AntMark from "@/components/brand/AntMark";
import { btn } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <AntMark size={64} className="mx-auto" />
        <h1 className="mt-4 font-display text-[26px] font-bold">Halaman tidak ditemukan</h1>
        <p className="mt-1 text-[14px] text-ink-3">Mungkin datanya sudah dihapus, atau alamatnya salah ketik.</p>
        <Link href="/dashboard" className={btn("primary", "md", "mt-6")}>Ke dashboard</Link>
      </div>
    </main>
  );
}
