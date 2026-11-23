"use client";
import { Printer } from "lucide-react";
export function PrintButton({ label }: { label: string }) {
  return (
    <button onClick={() => window.print()} className="print:hidden inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-border px-4 text-sm font-semibold text-muted hover:text-text">
      <Printer size={16} aria-hidden="true" /> {label}
    </button>
  );
}
