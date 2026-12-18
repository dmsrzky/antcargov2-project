import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getEntity } from "@/lib/master/registry";
import { delegateOf } from "@/lib/master/server";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import SearchBar from "@/components/ui/SearchBar";
import Pagination, { parsePage } from "@/components/ui/Pagination";
import EmptyState from "@/components/ui/EmptyState";
import StatusBadge from "@/components/ui/StatusBadge";
import { btn } from "@/components/ui/button";
import { selectCls } from "@/components/ui/form";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

export async function generateMetadata({ params }: { params: Promise<{ entity: string }> }) {
  const e = getEntity((await params).entity);
  return { title: e?.title ?? "Master" };
}

export default async function MasterListPage({
  params,
  searchParams,
}: {
  params: Promise<{ entity: string }>;
  searchParams: Promise<{ q?: string; page?: string; status?: string }>;
}) {
  await requireUser();
  const e = getEntity((await params).entity);
  if (!e) notFound();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = parsePage(sp.page);
  const status = sp.status === "aktif" || sp.status === "nonaktif" ? sp.status : "";

  const where: Record<string, unknown> = { ...(e.where ?? {}) };
  if (q) where.OR = e.search.map((f) => ({ [f]: { contains: q, mode: "insensitive" } }));
  if (status) where.aktif = status === "aktif";

  const [total, rows] = await Promise.all([
    delegateOf(e).count({ where }),
    delegateOf(e).findMany({ where, include: e.include, orderBy: e.orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow={`Master data · ${e.group}`}
        title={e.title}
        actions={
          <Link href={`/master/${e.key}/baru`} className={btn("primary")}>
            <Plus size={16} /> Tambah {e.singular.toLowerCase()}
          </Link>
        }
      />
      <Card className="overflow-hidden">
        <SearchBar q={q} placeholder={`Cari ${e.title.toLowerCase()}…`}>
          <select name="status" defaultValue={status} className={cn(selectCls, "w-auto min-w-[150px]")}>
            <option value="">Semua status</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
        </SearchBar>
        {rows.length === 0 ? (
          <EmptyState title={q ? "Tidak ada yang cocok" : `Belum ada ${e.singular.toLowerCase()}`}>
            {q ? "Coba kata kunci lain." : "Tambahkan data pertama lewat tombol kuning di atas."}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-left text-[11.5px] font-bold uppercase tracking-wide text-ink-3">
                  {e.columns.map((c) => (
                    <th key={c.key} className={cn("px-4 py-3 sm:px-5", c.kind === "num" && "text-right", c.hideOnMobile && "hidden md:table-cell")}>{c.label}</th>
                  ))}
                  <th className="w-px px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r: { id: number }) => {
                  const row = e.toRow(r);
                  return (
                    <tr key={r.id} className="border-b border-line last:border-0 hover:bg-ant-soft/40">
                      {e.columns.map((c, i) => {
                        const v = row[c.key];
                        return (
                          <td key={c.key} className={cn("px-4 py-3 sm:px-5", c.kind === "num" && "num text-right", c.kind === "mono" && "font-mono text-[12.5px]", c.hideOnMobile && "hidden md:table-cell")}>
                            {c.kind === "bool" ? (
                              <StatusBadge status={v ? "Y" : "N"} kind="other" />
                            ) : i === 0 ? (
                              <Link href={`/master/${e.key}/${r.id}`} className="font-semibold hover:underline">{String(v ?? "-")}</Link>
                            ) : (
                              <span className={cn(v == null || v === "-" ? "text-ink-3" : "")}>{v == null || v === "" ? "-" : String(v)}</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="whitespace-nowrap px-4 py-2 text-right">
                        <div className="flex justify-end gap-1.5">
                          {e.rowLinks?.map((l) => (
                            <Link key={l.label} href={l.href(r.id)} className={btn("outline", "sm")}>{l.label}</Link>
                          ))}
                          <Link href={`/master/${e.key}/${r.id}`} className={btn("ghost", "sm")} aria-label="Ubah">
                            <Pencil size={14} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath={`/master/${e.key}`} params={{ q, status }} />
      </Card>
    </>
  );
}
