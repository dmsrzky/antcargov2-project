"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Boxes, CreditCard, BarChart3, Database, Building2, SlidersHorizontal, Globe,
  ChevronDown, Menu, X, LogOut, KeyRound,
} from "lucide-react";
import AntMark, { Wordmark } from "@/components/brand/AntMark";
import { NAV, type NavGroup } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/app/login/actions";

// Menu sidebar TIDAK di-prefetch: ada ±40 link, dan prefetch tiap link =
// satu request server + query cek login. Itu yang sempat menghabiskan batas
// koneksi database. Kerangka loading tetap muncul saat menu diklik.
const ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  dashboard: LayoutDashboard, module: Boxes, payment: CreditCard, report: BarChart3,
  master: Database, office: Building2, settings: SlidersHorizontal, website: Globe,
};

function isActive(pathname: string, href: string) {
  if (href === "/pembayaran") return pathname === "/pembayaran" || /^\/pembayaran\/(baru|\d+)/.test(pathname);
  return pathname === href || pathname.startsWith(href + "/");
}

function groupActive(g: NavGroup, pathname: string) {
  if (g.href) return isActive(pathname, g.href);
  return (g.sections ?? []).some((s) => s.items.some((i) => isActive(pathname, i.href)));
}

export default function Sidebar({ user }: { user: { nama: string; role: string; cabang: string | null } }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const groups = NAV.filter((g) => !g.adminOnly || user.role === "ADMIN");
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(groups.map((g) => [g.label, groupActive(g, pathname)])),
  );

  // Tutup drawer HP setiap pindah halaman
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMobileOpen(false), [pathname]);

  const initials = user.nama.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  const nav = (
    <div className="flex h-full flex-col bg-asphalt text-white">
      <div className="tape h-1.5 shrink-0" />
      <div className="flex items-center gap-3 px-5 pb-5 pt-5">
        <div className="grid size-11 place-items-center rounded-xl bg-white/[0.07] ring-1 ring-white/10">
          <AntMark size={34} />
        </div>
        <div>
          <div className="text-[19px]"><Wordmark dark /></div>
          <p className="mt-1 text-[11.5px] text-white/45">Sistem Operasional</p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4 [scrollbar-width:thin]" aria-label="Menu utama">
        {groups.map((g) => {
          const Icon = ICONS[g.icon] ?? Boxes;
          const active = groupActive(g, pathname);
          if (g.href) {
            return (
              <Link
                key={g.label}
                href={g.href}
                prefetch={false}
                className={cn(
                  "relative flex h-10 items-center gap-3 rounded-lg px-3 text-[14px] font-semibold transition",
                  active ? "bg-white/[0.08] text-white" : "text-white/65 hover:bg-white/[0.04] hover:text-white",
                )}
              >
                {active && <span className="tape absolute inset-y-2 left-0 w-1 rounded-full" />}
                <Icon size={18} className={active ? "text-ant" : ""} />
                {g.label}
              </Link>
            );
          }
          const isOpen = open[g.label];
          return (
            <div key={g.label}>
              <button
                onClick={() => setOpen((o) => ({ ...o, [g.label]: !o[g.label] }))}
                aria-expanded={isOpen}
                className={cn(
                  "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[14px] font-semibold transition",
                  active ? "text-white" : "text-white/65 hover:bg-white/[0.04] hover:text-white",
                )}
              >
                <Icon size={18} className={active ? "text-ant" : ""} />
                <span className="flex-1 text-left">{g.label}</span>
                <ChevronDown size={15} className={cn("text-white/40 transition-transform", isOpen && "rotate-180")} />
              </button>
              {isOpen && (
                <div className="mb-2 ml-[22px] border-l border-white/10 pl-3">
                  {g.sections!.map((s, si) => (
                    <div key={si} className="pt-1">
                      {s.heading && (
                        <p className="px-2 pb-1 pt-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-white/35">{s.heading}</p>
                      )}
                      {s.items.map((i) => {
                        const a = isActive(pathname, i.href);
                        return (
                          <Link
                            key={i.href}
                            href={i.href}
                            prefetch={false}
                            className={cn(
                              "relative flex h-8 items-center justify-between rounded-md px-2 text-[13px] transition",
                              a ? "bg-ant font-semibold text-asphalt" : "text-white/60 hover:bg-white/[0.05] hover:text-white",
                            )}
                          >
                            <span className="truncate">{i.label}</span>
                            {i.status === "soon" && (
                              <span className={cn("rounded px-1.5 py-px text-[9.5px] font-bold uppercase tracking-wide", a ? "bg-asphalt/15" : "bg-white/[0.07] text-white/40")}>
                                Segera
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-ant text-[13px] font-bold text-asphalt">{initials}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold">{user.nama}</p>
            <p className="truncate text-[11.5px] text-white/45">
              {user.role === "ADMIN" ? "Admin" : "Operator"}{user.cabang ? ` · ${user.cabang}` : ""}
            </p>
          </div>
          <Link href="/akun" title="Ganti password" className="grid size-8 place-items-center rounded-md text-white/50 hover:bg-white/10 hover:text-white">
            <KeyRound size={16} />
          </Link>
          <form action={logoutAction}>
            <button title="Keluar" className="grid size-8 place-items-center rounded-md text-white/50 hover:bg-white/10 hover:text-white">
              <LogOut size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Bar atas khusus HP */}
      <div className="no-print sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-white/10 bg-asphalt px-4 text-white lg:hidden">
        <button onClick={() => setMobileOpen(true)} className="grid size-9 place-items-center rounded-lg hover:bg-white/10" aria-label="Buka menu">
          <Menu size={20} />
        </button>
        <AntMark size={26} />
        <div className="text-[16px]"><Wordmark dark /></div>
      </div>

      <aside className="no-print sticky top-0 hidden h-dvh w-[268px] shrink-0 lg:block">{nav}</aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[86%] max-w-[300px] animate-rise shadow-2xl">
            {nav}
            <button onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 grid size-9 place-items-center rounded-lg text-white/70 hover:bg-white/10" aria-label="Tutup menu">
              <X size={20} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
