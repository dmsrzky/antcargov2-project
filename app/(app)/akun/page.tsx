import { requireUser } from "@/lib/auth";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import PasswordForm from "@/components/forms/PasswordForm";

export const metadata = { title: "Akun saya" };

export default async function AkunPage() {
  const user = await requireUser();
  return (
    <div className="max-w-lg">
      <PageHeader eyebrow="Akun saya" title={user.nama} description={`Login sebagai ${user.username} · ${user.role === "ADMIN" ? "Admin" : "Operator"}`} />
      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 font-display text-[16px] font-bold">Ganti password</h2>
        <PasswordForm />
      </Card>
    </div>
  );
}
