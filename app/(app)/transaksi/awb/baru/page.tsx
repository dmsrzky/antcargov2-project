import { requireUser } from "@/lib/auth";
import { newAwbInitial } from "@/lib/awb-initial";
import PageHeader from "@/components/ui/PageHeader";
import AwbForm from "@/components/forms/AwbForm";

export const metadata = { title: "AWB baru" };

export default async function NewAwbPage() {
  await requireUser();
  const { initial, pembagi } = await newAwbInitial();
  return (
    <>
      <PageHeader back={{ href: "/transaksi/awb", label: "On Site (AWB)" }} eyebrow="On Site add" title="AWB baru" />
      <AwbForm id={null} initial={initial} pembagiDefault={pembagi} />
    </>
  );
}
