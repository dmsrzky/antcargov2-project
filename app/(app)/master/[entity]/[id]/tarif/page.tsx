import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { wilayahKab } from "@/lib/master/registry";
import { deleteTarif } from "@/lib/actions/tarif";
import { rupiah, angka } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import SubmitButton from "@/components/ui/SubmitButton";
import TarifForm from "@/components/forms/TarifForm";

export const metadata = { title: "Tarif customer" };

export default async function TarifPage({ params }: { params: Promise<{ entity: string; id: string }> }) {
  await requireUser();
  const { entity, id: idStr } = await params;
  const id = parseInt(idStr, 10);
  if (entity !== "customer" || !Number.isFinite(id)) notFound();
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) notFound();
  const tarif = await prisma.customerPrice.findMany({
    where: { customerId: id },
    include: { layanan: true, moda: true, asal: true, tujuan: true },
    orderBy: [{ asal: { nama: "asc" } }, { tujuan: { nama: "asc" } }],
  });

  return (
    <>
      <PageHeader
        back={{ href: "/master/customer", label: "Customer" }}
        eyebrow="Tarif customer"
        title={customer.nama}
        description="Harga per kg untuk tiap rute. Dipakai otomatis saat membuat AWB untuk customer ini. Rute + layanan + moda yang sama akan menimpa harga lama."
      />
      <Card className="mb-5 p-5 sm:p-6">
        <h2 className="mb-4 font-display text-[16px] font-bold">Tambah / ubah tarif</h2>
        <TarifForm customerId={id} />
      </Card>
      <Card className="overflow-hidden">
        {tarif.length === 0 ? (
          <EmptyState title="Belum ada tarif">AWB untuk customer ini harus diisi harga manual sampai tarifnya ditambahkan.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-left text-[11.5px] font-bold uppercase tracking-wide text-ink-3">
                  <th className="px-5 py-3">Rute</th>
                  <th className="px-4 py-3">Layanan</th>
                  <th className="px-4 py-3">Moda</th>
                  <th className="px-4 py-3 text-right">Min kg</th>
                  <th className="px-4 py-3 text-right">Harga / kg</th>
                  <th className="px-4 py-3">Lead time</th>
                  <th className="w-px px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {tarif.map((t) => (
                  <tr key={t.id} className="border-b border-line last:border-0">
                    <td className="px-5 py-3 font-semibold">{wilayahKab(t.asal)} <span className="text-kraft">→</span> {wilayahKab(t.tujuan)}</td>
                    <td className="px-4 py-3">{t.layanan.nama}</td>
                    <td className="px-4 py-3">{t.moda.nama}</td>
                    <td className="num px-4 py-3 text-right">{angka(t.minKg, 1)}</td>
                    <td className="num px-4 py-3 text-right font-semibold">{rupiah(t.hargaPerKg)}</td>
                    <td className="px-4 py-3 text-ink-2">{t.leadTime ?? "-"}</td>
                    <td className="px-4 py-2">
                      <form action={deleteTarif.bind(null, id, t.id)}>
                        <SubmitButton variant="ghost" size="sm" pendingText="…" confirm="Hapus tarif rute ini?">
                          <Trash2 size={14} />
                        </SubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
