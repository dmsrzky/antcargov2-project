import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { editAwbInitial } from "@/lib/awb-initial";
import PageHeader from "@/components/ui/PageHeader";
import AwbForm from "@/components/forms/AwbForm";

export const metadata = { title: "Ubah AWB" };

export default async function EditAwbPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) notFound();
  const data = await editAwbInitial(id);
  if (!data) notFound();
  if (data.awb.status !== "ENTRY" || data.awb.paymentItems.length) redirect(`/transaksi/awb/${id}`);
  return (
    <>
      <PageHeader back={{ href: `/transaksi/awb/${id}`, label: data.awb.noAwb }} eyebrow="Ubah AWB" title={<span className="awb-no">{data.awb.noAwb}</span>} />
      <AwbForm id={id} initial={data.initial} pembagiDefault={data.pembagi} />
    </>
  );
}
