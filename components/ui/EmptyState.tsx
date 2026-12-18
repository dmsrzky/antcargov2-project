import AntMark from "@/components/brand/AntMark";

export default function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-16 place-items-center rounded-2xl bg-kraft-soft">
        <AntMark size={40} className="opacity-80" />
      </div>
      <p className="font-display text-[16px] font-bold">{title}</p>
      {children && <div className="mt-1.5 max-w-sm text-[13.5px] text-ink-3">{children}</div>}
    </div>
  );
}
