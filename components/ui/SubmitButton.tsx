"use client";

import { useFormStatus } from "react-dom";
import { btn } from "./button";

/** Tombol submit dengan status loading + konfirmasi opsional (untuk aksi berisiko). */
export default function SubmitButton({
  children,
  pendingText = "Menyimpan…",
  variant = "primary",
  size = "md",
  confirm,
  className,
  name,
  value,
}: {
  children: React.ReactNode;
  pendingText?: string;
  variant?: Parameters<typeof btn>[0];
  size?: Parameters<typeof btn>[1];
  confirm?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={btn(variant, size, className)}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? pendingText : children}
    </button>
  );
}
