"use client";

import { Printer } from "lucide-react";
import { btn } from "./button";

export default function PrintButton() {
  return (
    <button onClick={() => window.print()} className={btn("primary")}>
      <Printer size={16} /> Cetak
    </button>
  );
}
