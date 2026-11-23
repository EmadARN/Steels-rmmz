"use client";
import { useState } from "react";
import Link from "next/link";
export function MobileNav({ items, label, closeLabel }: { items: Array<{ href: string; label: string }>; label: string; closeLabel: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="md:hidden">
      <button type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label={label} onClick={() => setOpen((v) => !v)}
        className="cursor-pointer rounded-md border border-border p-2 text-text">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          {open ? <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" /> : <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <div id="mobile-menu" className="absolute inset-x-0 top-full z-40 border-b border-border bg-elevated shadow-lg">
          <ul className="mx-auto max-w-7xl space-y-1 p-4">
            {items.map((i) => (
              <li key={i.href}>
                <Link href={i.href} onClick={() => setOpen(false)} className="block rounded-md px-3 py-2.5 font-medium text-text hover:bg-brand-subtle">{i.label}</Link>
              </li>
            ))}
            <li className="px-3 pt-1 text-xs text-muted">{closeLabel}</li>
          </ul>
        </div>
      )}
    </div>
  );
}
