"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { loginAction } from "./actions";

export default function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, null);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Username</span>
        <input
          name="username"
          aria-label="Username"
          autoComplete="username"
          autoCapitalize="none"
          required
          className="h-12 w-full rounded-xl border border-line bg-surface px-4 text-[15px] outline-none transition focus:border-asphalt focus:ring-4 focus:ring-ant/30"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Password</span>
        <div className="relative">
          <input
            name="password"
            aria-label="Password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            className="h-12 w-full rounded-xl border border-line bg-surface px-4 pr-12 text-[15px] outline-none transition focus:border-asphalt focus:ring-4 focus:ring-ant/30"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center text-ink-3 hover:text-ink"
            aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </label>
      {state && !state.ok && (
        <p role="alert" className="rounded-lg bg-stop-soft px-3 py-2.5 text-[13px] font-medium text-stop">
          {state.message}
        </p>
      )}
      <button
        disabled={pending}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ant text-[15px] font-bold text-asphalt shadow-[0_2px_0_#1d1d1f] transition hover:-translate-y-px hover:shadow-[0_3px_0_#1d1d1f] active:translate-y-0.5 active:shadow-none disabled:opacity-60"
      >
        <LogIn size={18} /> {pending ? "Memeriksa…" : "Masuk"}
      </button>
    </form>
  );
}
