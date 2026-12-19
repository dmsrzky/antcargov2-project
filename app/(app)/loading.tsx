/**
 * Tampil SEGERA saat pindah menu, selagi server menyiapkan halaman.
 * Next.js juga memuat kerangka ini lebih dulu (prefetch), jadi klik menu
 * terasa langsung merespons walau datanya masih diambil.
 */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Memuat halaman" className="animate-pulse">
      <div className="mb-6 space-y-2">
        <div className="h-3 w-28 rounded bg-black/10" />
        <div className="h-8 w-64 rounded-lg bg-black/10" />
      </div>
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
        <div className="tape h-1.5 opacity-60" />
        <div className="border-b border-line p-4 sm:px-5">
          <div className="h-10 w-full max-w-md rounded-[10px] bg-black/[0.06]" />
        </div>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-0">
            <div className="h-6 w-32 rounded-md bg-black/[0.07]" />
            <div className="h-4 flex-1 rounded bg-black/[0.05]" />
            <div className="hidden h-4 w-24 rounded bg-black/[0.05] sm:block" />
            <div className="h-6 w-20 rounded-full bg-black/[0.06]" />
          </div>
        ))}
      </div>
    </div>
  );
}
