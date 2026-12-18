import { cn } from "@/lib/utils";

export const inputCls =
  "h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-[13.5px] text-ink outline-none transition placeholder:text-ink-3 hover:border-line-strong focus:border-asphalt focus:ring-4 focus:ring-ant/25 disabled:bg-surface-2 disabled:text-ink-3 [&[readonly]]:bg-surface-2";

export const selectCls = cn(inputCls, "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2385858c%22 stroke-width=%222.5%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:14px] bg-[right_12px_center] bg-no-repeat pr-9");

export function Field({
  label,
  hint,
  error,
  required,
  className,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cn("block min-w-0", className)}>
      <span className="mb-1.5 block text-[12.5px] font-semibold text-ink-2">
        {label}
        {required && <span className="ml-0.5 text-stop">*</span>}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-[12px] font-medium text-stop">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-[12px] text-ink-3">{hint}</span>
      ) : null}
    </label>
  );
}

export function FormSection({ title, desc, children, className }: { title: string; desc?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6", className)}>
      <h2 className="font-display text-[16px] font-bold tracking-tight">{title}</h2>
      {desc && <p className="mt-0.5 text-[13px] text-ink-3">{desc}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
