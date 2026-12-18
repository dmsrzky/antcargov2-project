"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { saveMaster } from "@/lib/master/actions";
import type { ClientEntity, FieldDef } from "@/lib/master/types";
import { Field, FormSection, inputCls, selectCls } from "@/components/ui/form";
import { btn } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import RelationSelect from "./RelationSelect";

type Val = string | number | boolean | null;

export default function MasterForm({
  entity,
  id,
  initial,
  initialLabels,
}: {
  entity: ClientEntity;
  id: number | null;
  initial: Record<string, Val>;
  initialLabels: Record<string, string>;
}) {
  const [state, action, pending] = useActionState(saveMaster.bind(null, entity.key, id), null);
  const [values, setValues] = useState<Record<string, Val>>(() => {
    const v: Record<string, Val> = {};
    for (const f of entity.fields) v[f.name] = initial[f.name] ?? (id ? null : f.defaultValue ?? null);
    return v;
  });
  const [labels, setLabels] = useState<Record<string, string>>(initialLabels);
  const errors = state?.fieldErrors ?? {};

  const set = (name: string, v: Val) => setValues((s) => ({ ...s, [name]: v }));

  /** Kalau induk berubah, kosongkan semua turunan (kabupaten -> kecamatan -> kelurahan) */
  function clearChildren(parentName: string, next: Record<string, Val>) {
    for (const f of entity.fields) {
      if (f.dependsOn === parentName) {
        next[f.name] = null;
        if (f.fill) next[f.fill.to] = null;
        clearChildren(f.name, next);
      }
    }
  }

  const sections = Array.from(new Set(entity.fields.map((f) => f.section ?? entity.singular)));

  function renderField(f: FieldDef) {
    const v = values[f.name];
    const err = errors[f.name];
    if (f.type === "bool") {
      return (
        <label key={f.name} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border border-line px-4 py-3 hover:border-line-strong", f.full && "sm:col-span-2")}>
          <input type="checkbox" name={f.name} checked={Boolean(v)} onChange={(e) => set(f.name, e.target.checked)} className="mt-0.5 size-4.5 accent-asphalt" />
          <span>
            <span className="block text-[13.5px] font-semibold">{f.label}</span>
            {f.hint && <span className="block text-[12px] text-ink-3">{f.hint}</span>}
          </span>
        </label>
      );
    }
    let control: React.ReactNode;
    if (f.type === "relation") {
      const parentVal = f.dependsOn ? (values[f.dependsOn] as number | null) : undefined;
      control = (
        <RelationSelect
          name={f.name}
          entity={f.relation!}
          value={(v as number) ?? null}
          label={labels[f.name]}
          invalid={!!err}
          parent={f.parentField ? { field: f.parentField, value: parentVal ?? null } : undefined}
          onChange={(o) => {
            setLabels((l) => ({ ...l, [f.name]: o?.label ?? "" }));
            setValues((s) => {
              const next = { ...s, [f.name]: o?.id ?? null };
              clearChildren(f.name, next);
              if (f.fill && o?.meta?.[f.fill.from] != null) next[f.fill.to] = String(o.meta[f.fill.from]);
              return next;
            });
          }}
        />
      );
    } else if (f.type === "select") {
      control = (
        <select name={f.name} value={(v as string) ?? ""} onChange={(e) => set(f.name, e.target.value)} className={cn(selectCls, err && "border-stop")}>
          {!f.required && <option value="">—</option>}
          {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    } else if (f.type === "textarea") {
      control = (
        <textarea name={f.name} value={(v as string) ?? ""} onChange={(e) => set(f.name, e.target.value)} rows={3} className={cn(inputCls, "h-auto py-2", err && "border-stop")} />
      );
    } else {
      control = (
        <input
          name={f.name}
          type={f.type === "email" ? "email" : f.type === "tel" ? "tel" : "text"}
          inputMode={f.type === "int" ? "numeric" : f.type === "float" ? "decimal" : undefined}
          value={v == null ? "" : String(v)}
          onChange={(e) => set(f.name, e.target.value)}
          placeholder={f.placeholder}
          className={cn(inputCls, err && "border-stop")}
        />
      );
    }
    return (
      <Field key={f.name} label={f.label} required={f.required} hint={f.hint} error={err} className={f.full ? "sm:col-span-2" : undefined}>
        {control}
      </Field>
    );
  }

  return (
    <form action={action} className="space-y-5">
      {sections.map((s) => (
        <FormSection key={s} title={s}>
          <div className="grid gap-4 sm:grid-cols-2">{entity.fields.filter((f) => (f.section ?? entity.singular) === s).map(renderField)}</div>
        </FormSection>
      ))}
      {state && !state.ok && (
        <p role="alert" className="rounded-xl bg-stop-soft px-4 py-3 text-[13.5px] font-medium text-stop">{state.message}</p>
      )}
      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-line bg-page/90 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <Link href={`/master/${entity.key}`} className={btn("ghost")}>Batal</Link>
        <button disabled={pending} className={btn("primary")}>{pending ? "Menyimpan…" : id ? "Simpan perubahan" : `Simpan ${entity.singular.toLowerCase()}`}</button>
      </div>
    </form>
  );
}
