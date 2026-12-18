"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { createManifest, kandidatAwb, type KandidatAwb } from "@/lib/actions/manifest";
import { Field, FormSection, inputCls } from "@/components/ui/form";
import { btn } from "@/components/ui/button";
import { angka, isoDate, tanggal } from "@/lib/format";
import { cn } from "@/lib/utils";
import RelationSelect from "./RelationSelect";
import type { Option } from "@/lib/master/types";

type Sel = { id: number | null; label: string };
const none: Sel = { id: null, label: "" };
const sel = (o: Option | null): Sel => (o ? { id: o.id, label: o.label } : none);

export default function ManifestBuilder({ defaultModa }: { defaultModa: Sel }) {
  const [state, action, pending] = useActionState(createManifest, null);
  const [asal, setAsal] = useState(none);
  const [tujuan, setTujuan] = useState(none);
  const [moda, setModa] = useState(defaultModa);
  const [vehicle, setVehicle] = useState(none);
  const [driver, setDriver] = useState(none);
  const [list, setList] = useState<KandidatAwb[]>([]);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [loading, startLoading] = useTransition();
  const e = state?.fieldErrors ?? {};

  useEffect(() => {
    if (!asal.id || !tujuan.id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setList([]);
      setPicked(new Set());
      return;
    }
    startLoading(async () => {
      const res = await kandidatAwb(asal.id!, tujuan.id);
      setList(res);
      setPicked(new Set(res.map((r) => r.id)));
    });
  }, [asal.id, tujuan.id]);

  const chosen = list.filter((r) => picked.has(r.id));
  const toggle = (id: number) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <form action={action} className="space-y-5">
      <FormSection title="Rute & armada" desc="Pilih rute dulu — AWB Entry dengan rute yang sama akan muncul di bawah.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Kota asal" required error={e.asalId}>
            <RelationSelect name="asalId" entity="kabupaten" value={asal.id} label={asal.label} onChange={(o) => setAsal(sel(o))} invalid={!!e.asalId} />
          </Field>
          <Field label="Kota tujuan" required error={e.tujuanId}>
            <RelationSelect name="tujuanId" entity="kabupaten" value={tujuan.id} label={tujuan.label} onChange={(o) => setTujuan(sel(o))} invalid={!!e.tujuanId} />
          </Field>
          <Field label="Tanggal berangkat" required error={e.tanggal}>
            <input type="date" name="tanggal" defaultValue={isoDate()} className={inputCls} />
          </Field>
          <Field label="Moda">
            <RelationSelect name="modaId" entity="moda" value={moda.id} label={moda.label} onChange={(o) => setModa(sel(o))} />
          </Field>
          <Field label="Kendaraan">
            <RelationSelect name="vehicleId" entity="vehicle" value={vehicle.id} label={vehicle.label} onChange={(o) => setVehicle(sel(o))} />
          </Field>
          <Field label="Driver">
            <RelationSelect name="driverId" entity="driver" value={driver.id} label={driver.label} onChange={(o) => setDriver(sel(o))} />
          </Field>
          <Field label="Keterangan" className="sm:col-span-2 lg:col-span-3">
            <input name="keterangan" className={inputCls} placeholder="Mis. nama kapal / no. pelayaran" />
          </Field>
        </div>
      </FormSection>

      <section className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-display text-[16px] font-bold">AWB siap berangkat</h2>
            <p className="text-[13px] text-ink-3">
              {!asal.id || !tujuan.id ? "Pilih rute untuk melihat AWB." : loading ? "Memuat…" : `${list.length} AWB berstatus Entry di rute ini.`}
            </p>
          </div>
          {list.length > 0 && (
            <div className="flex gap-2">
              <button type="button" className={btn("ghost", "sm")} onClick={() => setPicked(new Set(list.map((r) => r.id)))}>Pilih semua</button>
              <button type="button" className={btn("ghost", "sm")} onClick={() => setPicked(new Set())}>Kosongkan</button>
            </div>
          )}
        </div>
        {list.length > 0 && (
          <ul className="divide-y divide-line">
            {list.map((r) => (
              <li key={r.id}>
                <label className={cn("flex cursor-pointer items-center gap-4 px-5 py-3 hover:bg-ant-soft/40", picked.has(r.id) && "bg-ant-soft/30")}>
                  <input type="checkbox" name="awbId" value={r.id} checked={picked.has(r.id)} onChange={() => toggle(r.id)} className="size-4.5 accent-asphalt" />
                  <span className="awb-no w-[130px] shrink-0 text-[13px]">{r.noAwb}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{r.penerima}</span>
                    <span className="block truncate text-[12px] text-ink-3">dari {r.pengirim} · {tanggal(r.tanggal)}</span>
                  </span>
                  <span className="num shrink-0 text-right text-[13px]">{r.koli} koli<br /><span className="text-ink-3">{angka(r.berat)} kg</span></span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      {state && !state.ok && <p role="alert" className="rounded-xl bg-stop-soft px-4 py-3 text-[13.5px] font-medium text-stop">{state.message}</p>}

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-page/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:bg-surface sm:px-5">
        <p className="num text-[13.5px]">
          <b>{chosen.length}</b> AWB · <b>{angka(chosen.reduce((s, r) => s + r.koli, 0))}</b> koli · <b>{angka(chosen.reduce((s, r) => s + r.berat, 0))}</b> kg
        </p>
        <div className="flex gap-2">
          <Link href="/manifest" className={btn("ghost")}>Batal</Link>
          <button disabled={pending || chosen.length === 0} className={btn("primary")}>{pending ? "Menyimpan…" : "Buat manifest"}</button>
        </div>
      </div>
    </form>
  );
}
