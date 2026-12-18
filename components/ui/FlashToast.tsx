"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type Flash = { message: string; type: "success" | "error"; id: number };

/**
 * Menampilkan pesan dari setFlash() sekali. Layout membaca cookie di server
 * lalu mengoper ke sini; komponen ini menghapus cookie supaya tidak muncul lagi.
 */
export default function FlashToast({ flash }: { flash: Flash | null }) {
  const [hidden, setHidden] = useState<number | null>(null);

  useEffect(() => {
    if (!flash) return;
    document.cookie = "ant_flash=; Max-Age=0; path=/";
    const t = setTimeout(() => setHidden(flash.id), 4500);
    return () => clearTimeout(t);
  }, [flash]);

  if (!flash || hidden === flash.id) return null;
  const ok = flash.type === "success";
  return (
    <div className="no-print fixed inset-x-4 bottom-4 z-50 flex justify-center sm:inset-x-auto sm:bottom-6 sm:right-6" role="status">
      <div
        key={flash.id}
        className={cn(
          "flex max-w-md animate-toast items-start gap-3 rounded-xl border bg-asphalt px-4 py-3 text-[13.5px] text-white shadow-2xl",
          ok ? "border-ant/40" : "border-stop/50",
        )}
      >
        {ok ? <CheckCircle2 size={18} className="mt-px shrink-0 text-ant" /> : <XCircle size={18} className="mt-px shrink-0 text-stop" />}
        <span className="flex-1">{flash.message}</span>
        <button onClick={() => setHidden(flash.id)} className="text-white/50 hover:text-white" aria-label="Tutup">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
