import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getEntity, toClientEntity } from "@/lib/master/registry";
import PageHeader from "@/components/ui/PageHeader";
import MasterForm from "@/components/forms/MasterForm";

export default async function MasterNewPage({ params }: { params: Promise<{ entity: string }> }) {
  await requireUser();
  const e = getEntity((await params).entity);
  if (!e) notFound();
  return (
    <div className="max-w-4xl">
      <PageHeader back={{ href: `/master/${e.key}`, label: e.title }} title={`Tambah ${e.singular.toLowerCase()}`} />
      <MasterForm entity={toClientEntity(e)} id={null} initial={{}} initialLabels={{}} />
    </div>
  );
}
