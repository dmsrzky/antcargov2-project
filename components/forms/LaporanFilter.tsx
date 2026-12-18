"use client";

import { useState } from "react";
import { Field, inputCls } from "@/components/ui/form";
import { btn } from "@/components/ui/button";
import RelationSelect from "./RelationSelect";

export default function LaporanFilter({ dari, sampai, customer, batal }: { dari: string; sampai: string; customer: { id: number | null; label: string }; batal: boolean }) {
  const [c, setC] = useState(customer);
  return (
    <form className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1fr_1fr_1.6fr_auto_auto] lg:items-end">
      <Field label="Dari tanggal"><input type="date" name="dari" defaultValue={dari} className={inputCls} /></Field>
      <Field label="Sampai tanggal"><input type="date" name="sampai" defaultValue={sampai} className={inputCls} /></Field>
      <Field label="Customer">
        <RelationSelect name="customerId" entity="customer" value={c.id} label={c.label} onChange={(o) => setC(o ? { id: o.id, label: o.label } : { id: null, label: "" })} placeholder="Semua customer" />
      </Field>
      <label className="flex h-10 items-center gap-2 text-[13px] font-medium text-ink-2">
        <input type="checkbox" name="batal" value="1" defaultChecked={batal} className="size-4 accent-asphalt" /> Termasuk batal
      </label>
      <button className={btn("dark")}>Tampilkan</button>
    </form>
  );
}
