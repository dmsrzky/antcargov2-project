import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { findSoon } from "@/lib/nav";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";

export default async function SoonPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireUser();
  const label = findSoon((await params).slug);
  if (!label) notFound();
  return (
    <>
      <PageHeader eyebrow="Segera" title={label} />
      <Card className="tape-soft overflow-hidden">
        <div className="max-w-xl px-6 py-14 sm:px-10">
          <p className="font-display text-[20px] font-bold">Menu ini belum dibangun.</p>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
            Posisinya sudah disiapkan supaya alur menu sama dengan sistem lama. Isinya dibangun setelah kolom dan alurnya
            dicocokkan dengan sistem lama, supaya data hasil migrasi nanti pas.
          </p>
        </div>
      </Card>
    </>
  );
}
