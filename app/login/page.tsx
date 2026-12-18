import type { Metadata } from "next";
import AntMark, { Wordmark } from "@/components/brand/AntMark";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-asphalt p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="tape absolute inset-x-0 top-0 h-2.5" />
        <div className="flex items-center gap-3">
          <div className="grid size-14 place-items-center rounded-2xl bg-white/[0.06] ring-1 ring-white/10">
            <AntMark size={42} />
          </div>
          <div className="text-[26px]"><Wordmark dark /></div>
        </div>

        <div className="max-w-md">
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.18em] text-ant">Sistem operasional</p>
          <h1 className="font-display text-[44px] font-bold leading-[1.05] tracking-tight">
            Setiap resi tercatat, dari gudang asal sampai tangan penerima.
          </h1>
        </div>

        <div className="grid grid-cols-5 gap-2 text-[11px] font-semibold uppercase tracking-wide text-white/50">
          {["Entry", "Manifest", "Berangkat", "Tiba", "Terkirim"].map((s, i) => (
            <div key={s}>
              <div className={`mb-2 h-1 rounded-full ${i < 4 ? "bg-ant" : "bg-white/20"}`} />
              {s}
            </div>
          ))}
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm animate-rise">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <AntMark size={40} />
            <div className="text-[22px]"><Wordmark /></div>
          </div>
          <h2 className="font-display text-[28px] font-bold tracking-tight">Masuk</h2>
          <p className="mb-7 mt-1 text-[14px] text-ink-3">Pakai akun yang dibuatkan admin kantor.</p>
          <LoginForm next={next} />
        </div>
      </section>
    </main>
  );
}
