"use client";

import { useActionState } from "react";
import { changeOwnPassword } from "@/lib/actions/users";
import { Field, inputCls } from "@/components/ui/form";
import { btn } from "@/components/ui/button";

export default function PasswordForm() {
  const [state, action, pending] = useActionState(changeOwnPassword, null);
  const e = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4">
      <Field label="Password lama" error={e.lama}><input name="lama" type="password" autoComplete="current-password" required className={inputCls} /></Field>
      <Field label="Password baru" error={e.baru} hint="Minimal 8 karakter"><input name="baru" type="password" autoComplete="new-password" required className={inputCls} /></Field>
      <Field label="Ulangi password baru" error={e.ulang}><input name="ulang" type="password" autoComplete="new-password" required className={inputCls} /></Field>
      {state && <p className={`text-[13px] font-medium ${state.ok ? "text-go" : "text-stop"}`}>{state.message}</p>}
      <button disabled={pending} className={btn("primary")}>{pending ? "Menyimpan…" : "Ganti password"}</button>
    </form>
  );
}
