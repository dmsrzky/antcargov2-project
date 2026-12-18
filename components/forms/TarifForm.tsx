"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { saveTarif } from "@/lib/actions/tarif";
import { Field, inputCls } from "@/components/ui/form";
import { btn } from "@/components/ui/button";
import RelationSelect from "./RelationSelect";

type Sel = { id: number | null; label: string };
const empty: Sel = { id: null, label: "" };

export default function TarifForm({ customerId }: { customerId: number }) {
  const [state, action, pending] = useActionState(saveTarif.bind(null, customerId), null);
  const [layanan, setLayanan] = useState(empty);
  const [moda, setModa] = useState(empty);
  const [asal, setAsal] = useState(empty);
  const [tujuan, setTujuan] = useState(empty);
  const formRef = useRef<HTMLFormElement>(null);
  const e = state?.fieldErrors ?? {};

  useEffect(() => {
    if (state?.ok) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset rute tujuan supaya bisa input rute berikutnya cepat
      setTujuan(empty);
      formRef.current?.querySelectorAll<HTMLInputElement>("input[data-reset]").forEach((i) => (i.value = ""));
    }
  }, [state]);

  return (
    <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Layanan" required error={e.layananId}>
        <RelationSelect name="layananId" entity="layanan" value={layanan.id} label={layanan.label} invalid={!!e.layananId}
          onChange={(o) => setLayanan(o ? { id: o.id, label: o.label } : empty)} />
      </Field>
      <Field label="Moda" required error={e.modaId}>
        <RelationSelect name="modaId" entity="moda" value={moda.id} label={moda.label} invalid={!!e.modaId}
          onChange={(o) => setModa(o ? { id: o.id, label: o.label } : empty)} />
      </Field>
      <Field label="Asal" required error={e.asalId}>
        <RelationSelect name="asalId" entity="kabupaten" value={asal.id} label={asal.label} invalid={!!e.asalId}
          onChange={(o) => setAsal(o ? { id: o.id, label: o.label } : empty)} />
      </Field>
      <Field label="Tujuan" required error={e.tujuanId}>
        <RelationSelect name="tujuanId" entity="kabupaten" value={tujuan.id} label={tujuan.label} invalid={!!e.tujuanId}
          onChange={(o) => setTujuan(o ? { id: o.id, label: o.label } : empty)} />
      </Field>
      <Field label="Harga / kg (Rp)" required error={e.hargaPerKg}>
        <input name="hargaPerKg" data-reset inputMode="numeric" className={inputCls} placeholder="6500" />
      </Field>
      <Field label="Minimal kg">
        <input name="minKg" data-reset inputMode="decimal" className={inputCls} placeholder="10" />
      </Field>
      <Field label="Lead time">
        <input name="leadTime" data-reset className={inputCls} placeholder="3-4 hari" />
      </Field>
      <div className="flex items-end">
        <button disabled={pending} className={btn("primary", "md", "w-full")}>{pending ? "Menyimpan…" : "Simpan tarif"}</button>
      </div>
      {state && (
        <p className={`sm:col-span-2 lg:col-span-4 text-[13px] font-medium ${state.ok ? "text-go" : "text-stop"}`}>{state.message}</p>
      )}
    </form>
  );
}
