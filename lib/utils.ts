import { twMerge } from "tailwind-merge";

/** Gabung kelas Tailwind; kelas belakangan menang kalau bentrok (mis. w-full vs w-auto). */
export function cn(...parts: (string | false | null | undefined)[]) {
  return twMerge(parts.filter(Boolean).join(" "));
}

/** Ambil angka dari input form; "1.500.000" / "1500000" / "" -> number */
export function toInt(v: FormDataEntryValue | null | undefined): number {
  if (v == null) return 0;
  const s = String(v).replace(/[^\d-]/g, "");
  const n = parseInt(s, 10);
  return Number.isFinite(n) ? n : 0;
}

export function toFloat(v: FormDataEntryValue | null | undefined): number {
  if (v == null) return 0;
  const s = String(v).replace(",", ".").replace(/[^\d.-]/g, "");
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

export function toIdOrNull(v: FormDataEntryValue | null | undefined): number | null {
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function str(v: FormDataEntryValue | null | undefined): string {
  return String(v ?? "").trim();
}

export function strOrNull(v: FormDataEntryValue | null | undefined): string | null {
  const s = str(v);
  return s ? s : null;
}

export type ActionState = { ok: boolean; message?: string; fieldErrors?: Record<string, string> } | null;
