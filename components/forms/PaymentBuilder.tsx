"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { createPayment, tagihanTerbuka, type Tagihan } from "@/lib/actions/payment";
import { Field, FormSection, inputCls } from "@/components/ui/form";
import { btn } from "@/components/ui/button";
import { METODE_BAYAR, isoDate, rupiah, tanggal } from "@/lib/format";
import { cn } from "@/lib/utils";
import RelationSelect from "./RelationSelect";

type Sel = { id: number | null; label: string };

export default function PaymentBuilder({ initialCustomer, initialAwbId, initialMetode }: { initialCustomer: Sel; initialAwbId: number | null; initialMetode: string }) {
  const [state, action, pending] = useActionState(createPayment, null);
  const [customer, setCustomer] = useState(initialCustomer);
  const [metode, setMetode] = useState(initialMetode);
  const [list, setList] = useState<Tagihan[]>([]);
  const [picked, setPicked] = useState<Set<number>>(new Set(initialAwbId ? [initialAwbId] : []));
  const [q, setQ] = useState("");
  const [loading, start] = useTransition();
  const e = state?.fieldErrors ?? {};

  useEffect(() => {
    const t = setTimeout(() => {
      start(async () => {
        const res = await tagihanTerbuka({ customerId: customer.id, awbId: !customer.id && !q ? initialAwbId : null, q: customer.id ? undefined : q });
        setList(res);
        setPicked((p) => new Set([...p].filter((id) => res.some((r) => r.id === id))));
      });
    }, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [customer.id, q, initialAwbId]);

  const chosen = list.filter((t) => picked.has(t.id));
  const total = chosen.reduce((s, t) => s + t.sisa, 0);
  const toggle = (id: number) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <form action={action} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-5">
        <FormSection title="Cari tagihan" desc="Pilih customer untuk melihat semua AWB yang belum lunas, atau cari nomor AWB untuk pelanggan umum.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer">
              <RelationSelect name="customerId" entity="customer" value={customer.id} label={customer.label}
                onChange={(o) => { setCustomer(o ? { id: o.id, label: o.label } : { id: null, label: "" }); setPicked(new Set()); }} placeholder="Semua / pelanggan umum" />
            </Field>
            {!customer.id && (
              <Field label="Cari No. AWB / pengirim">
                <input value={q} onChange={(ev) => setQ(ev.target.value)} className={inputCls} placeholder="Ketik minimal 3 karakter" />
              </Field>
            )}
          </div>
        </FormSection>

        <section className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="font-display text-[16px] font-bold">AWB belum lunas</h2>
              <p className="text-[13px] text-ink-3">{loading ? "Memuat…" : `${list.length} AWB`}</p>
            </div>
            {list.length > 1 && (
              <button type="button" className={btn("ghost", "sm")} onClick={() => setPicked(new Set(list.map((t) => t.id)))}>Pilih semua</button>
            )}
          </div>
          {list.length === 0 ? (
            <p className="px-5 py-10 text-center text-[13.5px] text-ink-3">{customer.id || q ? "Tidak ada tagihan terbuka." : "Pilih customer atau cari nomor AWB."}</p>
          ) : (
            <ul className="divide-y divide-line">
              {list.map((t) => (
                <li key={t.id}>
                  <label className={cn("flex cursor-pointer items-center gap-4 px-5 py-3 hover:bg-ant-soft/40", picked.has(t.id) && "bg-ant-soft/30")}>
                    <input type="checkbox" name="awbId" value={t.id} checked={picked.has(t.id)} onChange={() => toggle(t.id)} className="size-4.5 accent-asphalt" />
                    <span className="min-w-0 flex-1">
                      <span className="awb-no block text-[13px]">{t.noAwb}</span>
                      <span className="block truncate text-[12px] text-ink-3">{tanggal(t.tanggal)} · {t.rute} · {t.penerima} · {METODE_BAYAR[t.metode]}</span>
                    </span>
                    <span className="num text-right text-[13.5px] font-semibold">{rupiah(t.sisa)}{t.sisa !== t.total && <span className="block text-[11px] font-normal text-ink-3">dari {rupiah(t.total)}</span>}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <FormSection title="Pembayaran">
          <div className="space-y-4">
            <div>
              <span className="mb-1.5 block text-[12.5px] font-semibold text-ink-2">Metode <span className="text-stop">*</span></span>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(METODE_BAYAR).map(([k, label]) => (
                  <label key={k} className={cn("flex h-10 cursor-pointer items-center justify-center rounded-[10px] border text-[13px] font-semibold",
                    metode === k ? "border-asphalt bg-asphalt text-white" : "border-line text-ink-2 hover:border-line-strong")}>
                    <input type="radio" name="metode" value={k} checked={metode === k} onChange={() => setMetode(k)} className="sr-only" />{label}
                  </label>
                ))}
              </div>
              {e.metode && <p className="mt-1 text-[12px] text-stop">{e.metode}</p>}
            </div>
            <Field label="Tanggal bayar" required error={e.tanggal}><input type="date" name="tanggal" defaultValue={isoDate()} className={inputCls} /></Field>
            {metode !== "CASH" && (
              <>
                <Field label="Bank"><input name="bankNama" className={inputCls} placeholder="BCA / Mandiri / …" /></Field>
                <Field label="No. referensi / bukti transfer"><input name="noReferensi" className={inputCls} /></Field>
              </>
            )}
            <Field label="Keterangan"><input name="keterangan" className={inputCls} /></Field>
          </div>
        </FormSection>
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-line">
          <div className="flex items-end justify-between bg-asphalt px-5 py-4 text-white">
            <span className="text-[12px] font-semibold uppercase tracking-wide text-white/60">{chosen.length} AWB</span>
            <span className="num font-display text-[24px] font-bold text-ant">{rupiah(total)}</span>
          </div>
        </div>
        {state && !state.ok && <p role="alert" className="rounded-xl bg-stop-soft px-4 py-3 text-[13px] font-medium text-stop">{state.message}</p>}
        <div className="flex gap-2">
          <Link href="/pembayaran" className={btn("outline", "lg", "flex-1")}>Batal</Link>
          <button disabled={pending || chosen.length === 0} className={btn("primary", "lg", "flex-[2]")}>{pending ? "Menyimpan…" : "Simpan pembayaran"}</button>
        </div>
        <p className="text-[11.5px] text-ink-3">Setiap AWB dilunasi sebesar sisa tagihannya.</p>
      </aside>
    </form>
  );
}
