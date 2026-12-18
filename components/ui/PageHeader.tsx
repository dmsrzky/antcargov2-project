import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default function PageHeader({
  title,
  eyebrow,
  description,
  back,
  actions,
}: {
  title: React.ReactNode;
  eyebrow?: string;
  description?: React.ReactNode;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-ink">
            <ChevronLeft size={15} /> {back.label}
          </Link>
        )}
        {eyebrow && <p className="mb-1 text-[11.5px] font-bold uppercase tracking-[0.14em] text-ant-deep">{eyebrow}</p>}
        <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[14px] text-ink-3">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
