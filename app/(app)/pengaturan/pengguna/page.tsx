import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tanggalJam } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import StatusBadge from "@/components/ui/StatusBadge";
import { btn } from "@/components/ui/button";

export const metadata = { title: "User Management" };

export default async function UsersPage() {
  await requireAdmin();
  const users = await prisma.user.findMany({ orderBy: [{ aktif: "desc" }, { nama: "asc" }] });
  return (
    <>
      <PageHeader eyebrow="System setting" title="User Management" description="Siapa saja yang boleh masuk ke sistem. Password disimpan terenkripsi (hash) — admin pun tidak bisa melihatnya, hanya bisa menggantinya."
        actions={<Link href="/pengaturan/pengguna/baru" className={btn("primary")}><Plus size={16} /> Tambah pengguna</Link>} />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13.5px]">
            <thead>
              <tr className="border-b border-line bg-surface-2 text-left text-[11.5px] font-bold uppercase tracking-wide text-ink-3">
                <th className="px-5 py-3">Nama</th><th className="px-3 py-3">Username</th><th className="px-3 py-3">Peran</th>
                <th className="px-3 py-3">Cabang</th><th className="px-3 py-3">Login terakhir</th><th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-line last:border-0 hover:bg-ant-soft/40">
                  <td className="px-5 py-3"><Link href={`/pengaturan/pengguna/${u.id}`} className="font-semibold hover:underline">{u.nama}</Link></td>
                  <td className="px-3 py-3 font-mono text-[12.5px]">{u.username}</td>
                  <td className="px-3 py-3">{u.role === "ADMIN" ? "Admin" : "Operator"}</td>
                  <td className="px-3 py-3">{u.cabang ?? "-"}</td>
                  <td className="px-3 py-3 text-ink-2">{tanggalJam(u.lastLoginAt)}</td>
                  <td className="px-5 py-3"><StatusBadge status={u.aktif ? "Y" : "N"} kind="other" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
