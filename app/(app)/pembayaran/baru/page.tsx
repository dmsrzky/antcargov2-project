import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PageHeader from "@/components/ui/PageHeader";
import PaymentBuilder from "@/components/forms/PaymentBuilder";

export const metadata = { title: "Terima pembayaran" };

export default async function NewPaymentPage({ searchParams }: { searchParams: Promise<{ awb?: string }> }) {
  await requireUser();
  const awbId = parseInt((await searchParams).awb ?? "", 10);
  const awb = Number.isFinite(awbId) ? await prisma.awb.findUnique({ where: { id: awbId }, include: { customer: true } }) : null;
  return (
    <>
      <PageHeader back={{ href: "/pembayaran", label: "List Payment" }} eyebrow="Payment" title="Terima pembayaran" />
      <PaymentBuilder
        initialCustomer={awb?.customer ? { id: awb.customer.id, label: awb.customer.nama } : { id: null, label: "" }}
        initialAwbId={awb?.id ?? null}
        initialMetode={awb?.metodeBayar ?? "CASH"}
      />
    </>
  );
}
