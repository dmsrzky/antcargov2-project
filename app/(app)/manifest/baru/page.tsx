import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PageHeader from "@/components/ui/PageHeader";
import ManifestBuilder from "@/components/forms/ManifestBuilder";

export const metadata = { title: "Buat manifest" };

export default async function NewManifestPage() {
  await requireUser();
  const moda = await prisma.moda.findFirst({ where: { aktif: true }, orderBy: { id: "asc" } });
  return (
    <div className="max-w-5xl">
      <PageHeader back={{ href: "/manifest", label: "Manifest" }} eyebrow="Add manifest" title="Buat manifest" />
      <ManifestBuilder defaultModa={moda ? { id: moda.id, label: moda.nama } : { id: null, label: "" }} />
    </div>
  );
}
