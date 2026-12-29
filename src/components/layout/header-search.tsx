"use client";

import Form from "next/form";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import type { NavItem } from "./nav-links";

export function HeaderSearch({
  action,
  label,
  placeholder,
  closeLabel,
  categories,
  categoriesLabel,
}: {
  action: string;
  label: string;
  placeholder: string;
  closeLabel: string;
  categories: NavItem[];
  categoriesLabel: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        ref={trigger}
        aria-label={label}
        aria-haspopup="dialog"
        aria-controls="store-search-dialog"
        aria-expanded={open}
        className="site-header-icon"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
          input.current?.focus();
        }}
      >
        <Search size={19} aria-hidden="true" />
      </button>
      <dialog
        id="store-search-dialog"
        ref={dialog}
        aria-labelledby="store-search-title"
        className="site-search-dialog"
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="site-search-panel">
          <div className="flex items-center justify-between gap-4">
            <h2 id="store-search-title" className="store-subheading">
              {label}
            </h2>
            <button
              type="button"
              aria-label={closeLabel}
              className="site-header-icon"
              onClick={() => dialog.current?.close()}
            >
              <X size={21} aria-hidden="true" />
            </button>
          </div>
          <Form
            action={action}
            prefetch={false}
            role="search"
            className="mt-5 flex gap-2"
            onSubmit={() => dialog.current?.close()}
          >
            <label htmlFor="header-search" className="sr-only">
              {placeholder}
            </label>
            <input
              ref={input}
              id="header-search"
              name="q"
              type="search"
              dir="auto"
              required
              maxLength={160}
              placeholder={placeholder}
              className="store-field"
            />
            <button type="submit" className="store-button shrink-0" aria-label={label}>
              <Search size={18} aria-hidden="true" />
            </button>
          </Form>
          {categories.length > 0 && (
            <div className="mt-7 border-t border-border pt-5">
              <p className="mb-2 text-sm font-bold">{categoriesLabel}</p>
              <ul className="grid gap-1 sm:grid-cols-2">
                {categories.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      prefetch={false}
                      onNavigate={() => dialog.current?.close()}
                      className="flex min-h-11 items-center justify-between gap-2 rounded-sm px-2 text-sm hover:bg-brand-subtle"
                    >
                      {label}
                      <ArrowRight size={15} className="shrink-0 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
