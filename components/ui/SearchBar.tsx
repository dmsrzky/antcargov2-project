import { Search } from "lucide-react";
import { inputCls } from "./form";
import { btn } from "./button";
import { cn } from "@/lib/utils";

/** Form GET sederhana — pencarian dikerjakan di server (bukan filter di browser). */
export default function SearchBar({
  q,
  placeholder = "Cari…",
  children,
  action,
}: {
  q?: string;
  placeholder?: string;
  children?: React.ReactNode;
  action?: string;
}) {
  return (
    <form action={action} className="flex flex-wrap items-end gap-2.5 border-b border-line p-4 sm:px-5">
      <div className="relative min-w-[220px] flex-1">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
        <input name="q" defaultValue={q} placeholder={placeholder} className={cn(inputCls, "pl-9")} />
      </div>
      {children}
      <button className={btn("dark")}>Cari</button>
    </form>
  );
}
