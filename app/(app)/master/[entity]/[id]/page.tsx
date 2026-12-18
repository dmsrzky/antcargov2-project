import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getEntity, toClientEntity } from "@/lib/master/registry";
import { delegateOf, relationLabels } from "@/lib/master/server";
import { deleteMaster } from "@/lib/master/actions";
import PageHeader from "@/components/ui/PageHeader";
import MasterForm from "@/components/forms/MasterForm";
import SubmitButton from "@/components/ui/SubmitButton";

export default async function MasterEditPage({ params }: { params: Promise<{ entity: string; id: string }> }) {
  const user = await requireUser();
  const { entity, id: idStr } = await params;
  const e = getEntity(entity);
  const id = parseInt(idStr, 10);
  if (!e || !Number.isFinite(id)) notFound();
  const record = await delegateOf(e).findFirst({ where: { id, ...(e.where ?? {}) } });
  if (!record) notFound();
  const labels = await relationLabels(e, record);
  const initial = Object.fromEntries(e.fields.map((f) => [f.name, record[f.name] ?? null]));

  return (
    <div className="max-w-4xl">
      <PageHeader
        back={{ href: `/master/${e.key}`, label: e.title }}
        eyebrow={`Ubah ${e.singular.toLowerCase()}`}
        title={String(record.nama ?? record.nopol ?? record.kode ?? `#${id}`)}
        actions={
          user.role === "ADMIN" ? (
            <form action={deleteMaster.bind(null, e.key, id)}>
              <SubmitButton variant="danger" pendingText="Menghapus…" confirm={`Hapus ${e.singular.toLowerCase()} ini? Kalau masih dipakai data lain, penghapusan akan ditolak — nonaktifkan saja.`}>
                <Trash2 size={15} /> Hapus
              </SubmitButton>
            </form>
          ) : undefined
        }
      />
      <MasterForm entity={toClientEntity(e)} id={id} initial={initial} initialLabels={labels} />
    </div>
  );
}
