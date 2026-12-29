"use client";
import { Printer } from "lucide-react";
export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="store-button store-button--secondary print:hidden"
    >
      <Printer size={16} aria-hidden="true" /> {label}
    </button>
  );
}
