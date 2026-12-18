import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import PageHeader from "@/components/ui/PageHeader";
import PaymentTable from "@/components/PaymentTable";
import { btn } from "@/components/ui/button";

export const metadata = { title: "List Payment" };

export default async function PaymentListPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  return (
    <>
      <PageHeader eyebrow="Payment" title="List Payment" description="Pembayaran yang diterima. Satu pembayaran bisa melunasi beberapa AWB sekaligus."
        actions={<Link href="/pembayaran/baru" className={btn("primary")}><Plus size={16} /> Terima pembayaran</Link>} />
      <PaymentTable status="AKTIF" basePath="/pembayaran" sp={await searchParams} />
    </>
  );
}
