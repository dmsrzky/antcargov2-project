"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { searchOptions } from "@/lib/master/actions";
import type { Option } from "@/lib/master/types";
import { cn } from "@/lib/utils";
import { inputCls } from "@/components/ui/form";

/**
 * Dropdown yang bisa diketik untuk mencari (combobox). Opsi diambil dari
 * server per ketikan, jadi tetap cepat walau datanya puluhan ribu.
 */
export default function RelationSelect({
  name,
  entity,
  value,
  label,
  onChange,
  parent,
  placeholder = "Pilih…",
  disabled,
  invalid,
  clearable = true,
}: {
  name?: string;
  entity: string;
  value: number | null;
  label?: string | null;
  onChange: (opt: Option | null) => void;
  parent?: { field: string; value: number | null };
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  clearable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [options, setOptions] = useState<Option[]>([]);
  const [active, setActive] = useState(0);
  const [loading, startLoading] = useTransition();
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const needsParent = parent !== undefined && !parent.value;

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      startLoading(async () => {
        const res = await searchOptions(entity, q, parent);
        setOptions(res);
        setActive(0);
      });
    }, q ? 220 : 0);
    return () => clearTimeout(t);
  }, [open, q, entity, parent?.field, parent?.value]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  function choose(o: Option) {
    onChange(o);
    setOpen(false);
    setQ("");
  }

  return (
    <div ref={boxRef} className="relative">
      {name && <input type="hidden" name={name} value={value ?? ""} />}
      <button
        type="button"
        disabled={disabled || needsParent}
        onClick={() => {
          setOpen((o) => !o);
          setTimeout(() => inputRef.current?.focus(), 0);
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          inputCls,
          "flex items-center gap-2 text-left disabled:cursor-not-allowed",
          invalid && "border-stop",
          !value && "text-ink-3",
        )}
      >
        <span className="flex-1 truncate">{needsParent ? "Pilih yang di atas dulu" : value ? label ?? `#${value}` : placeholder}</span>
        {value && clearable && !disabled ? (
          <span
            role="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              onChange(null);
            }}
            className="grid size-6 place-items-center rounded text-ink-3 hover:bg-black/5 hover:text-ink"
            aria-label="Kosongkan"
          >
            <X size={14} />
          </span>
        ) : (
          <ChevronDown size={15} className="text-ink-3" />
        )}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 min-w-[240px] animate-rise overflow-hidden rounded-xl border border-line bg-surface shadow-xl">
          <div className="relative border-b border-line">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, options.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                if (e.key === "Enter") { e.preventDefault(); if (options[active]) choose(options[active]); }
                if (e.key === "Escape") setOpen(false);
              }}
              placeholder="Ketik untuk mencari…"
              className="h-11 w-full bg-transparent pl-9 pr-3 text-[13.5px] outline-none"
              role="combobox"
              aria-controls={listId}
              aria-expanded
            />
          </div>
          <ul id={listId} role="listbox" className="max-h-64 overflow-y-auto py-1">
            {loading && options.length === 0 && <li className="px-3 py-2.5 text-[13px] text-ink-3">Mencari…</li>}
            {!loading && options.length === 0 && <li className="px-3 py-2.5 text-[13px] text-ink-3">Tidak ada yang cocok.</li>}
            {options.map((o, i) => (
              <li
                key={o.id}
                role="option"
                aria-selected={o.id === value}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => { e.preventDefault(); choose(o); }}
                className={cn(
                  "flex cursor-pointer items-center gap-2 px-3 py-2 text-[13.5px]",
                  i === active && "bg-ant-soft",
                  o.id === value && "font-semibold",
                )}
              >
                <span className="flex-1">{o.label}</span>
                {o.id === value && <Check size={15} className="text-ant-deep" />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
