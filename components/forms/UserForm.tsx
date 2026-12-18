"use client";

import { useActionState } from "react";
import Link from "next/link";
import { saveUser } from "@/lib/actions/users";
import { Field, FormSection, inputCls, selectCls } from "@/components/ui/form";
import { btn } from "@/components/ui/button";

type U = { username: string; nama: string; role: string; cabang: string; aktif: boolean };

export default function UserForm({ id, initial }: { id: number | null; initial: U }) {
  const [state, action, pending] = useActionState(saveUser.bind(null, id), null);
  const e = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5">
      <FormSection title="Akun">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Username" required error={e.username} hint="Dipakai untuk login"><input name="username" defaultValue={initial.username} autoCapitalize="none" className={inputCls} /></Field>
          <Field label="Nama" required error={e.nama}><input name="nama" defaultValue={initial.nama} className={inputCls} /></Field>
          <Field label="Peran">
            <select name="role" defaultValue={initial.role} className={selectCls}>
              <option value="OPERATOR">Operator — input resi, manifest, payment</option>
              <option value="ADMIN">Admin — semua + kelola pengguna, batal payment</option>
            </select>
          </Field>
          <Field label="Cabang"><input name="cabang" defaultValue={initial.cabang} className={inputCls} placeholder="Denpasar" /></Field>
          <Field label={id ? "Password baru" : "Password"} required={!id} error={e.password} hint={id ? "Kosongkan kalau tidak diganti" : "Minimal 8 karakter"}>
            <input name="password" type="password" autoComplete="new-password" className={inputCls} />
          </Field>
          <label className="flex items-center gap-3 self-end rounded-xl border border-line px-4 py-2.5">
            <input type="checkbox" name="aktif" defaultChecked={initial.aktif} className="size-4 accent-asphalt" />
            <span className="text-[13.5px] font-semibold">Aktif <span className="block text-[12px] font-normal text-ink-3">Nonaktif = tidak bisa login, langsung keluar</span></span>
          </label>
        </div>
      </FormSection>
      {state && !state.ok && <p role="alert" className="rounded-xl bg-stop-soft px-4 py-3 text-[13.5px] font-medium text-stop">{state.message}</p>}
      <div className="flex justify-end gap-2">
        <Link href="/pengaturan/pengguna" className={btn("ghost")}>Batal</Link>
        <button disabled={pending} className={btn("primary")}>{pending ? "Menyimpan…" : "Simpan pengguna"}</button>
      </div>
    </form>
  );
}
