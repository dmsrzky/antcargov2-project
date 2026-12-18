import { requireAdmin } from "@/lib/auth";
import PageHeader from "@/components/ui/PageHeader";
import UserForm from "@/components/forms/UserForm";

export default async function NewUserPage() {
  await requireAdmin();
  return (
    <div className="max-w-3xl">
      <PageHeader back={{ href: "/pengaturan/pengguna", label: "User Management" }} title="Tambah pengguna" />
      <UserForm id={null} initial={{ username: "", nama: "", role: "OPERATOR", cabang: "", aktif: true }} />
    </div>
  );
}
