import { cn } from "@/lib/utils";

type Variant = "primary" | "dark" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

/** Kelas tombol — dipakai untuk <button> dan <Link> supaya tampilannya sama. */
export function btn(variant: Variant = "outline", size: Size = "md", extra?: string) {
  return cn(
    "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap font-semibold transition disabled:pointer-events-none disabled:opacity-50",
    size === "sm" && "h-8 rounded-lg px-3 text-[12.5px]",
    size === "md" && "h-10 rounded-[10px] px-4 text-[13.5px]",
    size === "lg" && "h-12 rounded-xl px-5 text-[15px]",
    variant === "primary" &&
      "bg-ant text-asphalt shadow-[0_2px_0_#1d1d1f] hover:-translate-y-px hover:shadow-[0_3px_0_#1d1d1f] active:translate-y-0.5 active:shadow-none",
    variant === "dark" && "bg-asphalt text-white hover:bg-asphalt-3",
    variant === "outline" && "border border-line-strong bg-surface text-ink hover:border-ink-3 hover:bg-surface-2",
    variant === "ghost" && "text-ink-2 hover:bg-black/5 hover:text-ink",
    variant === "danger" && "border border-stop/30 bg-surface text-stop hover:bg-stop-soft",
    extra,
  );
}
