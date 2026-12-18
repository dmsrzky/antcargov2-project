"use client";

import { btn } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h1 className="font-display text-[22px] font-bold">Halaman ini gagal dimuat</h1>
      <p className="mt-2 text-[14px] text-ink-3">Biasanya karena koneksi ke database terputus sebentar. Data yang sudah tersimpan tidak hilang.</p>
      <button onClick={reset} className={btn("primary", "md", "mt-6")}>Coba lagi</button>
    </div>
  );
}
