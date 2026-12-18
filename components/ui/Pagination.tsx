import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Paginasi berbasis URL (?page=), data diambil di server per halaman. */
export default function Pagination({
  page,
  pageSize,
  total,
  basePath,
  params,
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const q = sp.toString();
    return q ? `${basePath}?${q}` : basePath;
  };
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const linkCls = "grid size-9 place-items-center rounded-lg border border-line bg-surface text-ink-2 hover:border-ink-3";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-[13px] text-ink-3 sm:px-5">
      <span className="num">
        {from}–{to} dari {total.toLocaleString("id-ID")}
      </span>
      <div className="flex items-center gap-1.5">
        {page > 1 ? (
          <Link href={href(page - 1)} className={linkCls} aria-label="Halaman sebelumnya"><ChevronLeft size={16} /></Link>
        ) : (
          <span className={cn(linkCls, "opacity-40")}><ChevronLeft size={16} /></span>
        )}
        <span className="num px-2 font-semibold text-ink">{page} / {pages}</span>
        {page < pages ? (
          <Link href={href(page + 1)} className={linkCls} aria-label="Halaman berikutnya"><ChevronRight size={16} /></Link>
        ) : (
          <span className={cn(linkCls, "opacity-40")}><ChevronRight size={16} /></span>
        )}
      </div>
    </div>
  );
}

export function parsePage(v: string | undefined) {
  const n = parseInt(v ?? "1", 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}
