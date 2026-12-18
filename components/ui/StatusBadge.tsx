import { cn } from "@/lib/utils";
import { AWB_STATUS, MANIFEST_STATUS, PAYMENT_STATUS } from "@/lib/format";

const TONE = {
  wait: "bg-wait-soft text-wait",
  move: "bg-move-soft text-move",
  go: "bg-go-soft text-go",
  stop: "bg-stop-soft text-stop",
  neutral: "bg-black/5 text-ink-2",
  ant: "bg-ant-soft text-ant-deep",
} as const;

const MAP: Record<string, { label: string; tone: keyof typeof TONE }> = {
  ENTRY: { label: AWB_STATUS.ENTRY, tone: "wait" },
  MANIFEST: { label: AWB_STATUS.MANIFEST, tone: "ant" },
  BERANGKAT: { label: AWB_STATUS.BERANGKAT, tone: "move" },
  TIBA: { label: AWB_STATUS.TIBA, tone: "move" },
  TERKIRIM: { label: AWB_STATUS.TERKIRIM, tone: "go" },
  BATAL: { label: AWB_STATUS.BATAL, tone: "stop" },
  DISIAPKAN: { label: MANIFEST_STATUS.DISIAPKAN, tone: "wait" },
  M_BERANGKAT: { label: MANIFEST_STATUS.BERANGKAT, tone: "move" },
  M_TIBA: { label: MANIFEST_STATUS.TIBA, tone: "go" },
  AKTIF: { label: PAYMENT_STATUS.AKTIF, tone: "go" },
  P_BATAL: { label: PAYMENT_STATUS.BATAL, tone: "stop" },
  LUNAS: { label: "Lunas", tone: "go" },
  BELUM: { label: "Belum bayar", tone: "wait" },
  Y: { label: "Aktif", tone: "go" },
  N: { label: "Nonaktif", tone: "neutral" },
};

export default function StatusBadge({ status, kind = "awb" }: { status: string; kind?: "awb" | "manifest" | "payment" | "other" }) {
  const key = kind === "manifest" && status !== "DISIAPKAN" ? `M_${status}` : kind === "payment" && status === "BATAL" ? "P_BATAL" : status;
  const m = MAP[key] ?? { label: status, tone: "neutral" as const };
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold", TONE[m.tone])}>
      <span className="size-1.5 rounded-full bg-current" />
      {m.label}
    </span>
  );
}
