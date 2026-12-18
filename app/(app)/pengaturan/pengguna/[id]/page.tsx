import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PageHeader from "@/components/ui/PageHeader";
import UserForm from "@/components/forms/UserForm";

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = parseInt((await params).id, 10);
  const u = Number.isFinite(id) ? await prisma.user.findUnique({ where: { id } }) : null;
  if (!u) notFound();
  return (
    <div className="max-w-3xl">
      <PageHeader back={{ href: "/pengaturan/pengguna", label: "User Management" }} eyebrow="Ubah pengguna" title={u.nama} />
      <UserForm id={u.id} initial={{ username: u.username, nama: u.nama, role: u.role, cabang: u.cabang ?? "", aktif: u.aktif }} />
    </div>
  );
}
