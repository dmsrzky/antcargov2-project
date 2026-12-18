import { requireUser } from "@/lib/auth";
import PageHeader from "@/components/ui/PageHeader";
import PaymentTable from "@/components/PaymentTable";

export const metadata = { title: "List Batal Payment" };

export default async function BatalPaymentPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  return (
    <>
      <PageHeader eyebrow="Payment" title="List Batal Payment" description="Pembayaran yang dibatalkan tetap tercatat di sini, lengkap dengan siapa yang membatalkan dan alasannya." />
      <PaymentTable status="BATAL" basePath="/pembayaran/batal" sp={await searchParams} />
    </>
  );
}
