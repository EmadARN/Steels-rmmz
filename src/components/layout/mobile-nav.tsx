"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import type { NavItem } from "./nav-links";

export function MobileNav({
  items,
  categories,
  categoriesLabel,
  label,
  closeLabel,
  children,
}: {
  items: NavItem[];
  categories: NavItem[];
  categoriesLabel: string;
  label: string;
  closeLabel: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const desktop = matchMedia("(min-width: 64rem)");
    const onResize = () => {
      if (desktop.matches) dialog.current?.close();
    };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);

  function links(items: NavItem[]) {
    return items.map((item) => (
      <li key={item.href}>
        <Link
          href={item.href}
          prefetch={false}
          aria-current={pathname === item.href ? "page" : undefined}
          onNavigate={() => dialog.current?.close()}
          className="mobile-nav-link flex min-h-11 items-center rounded-sm px-3 font-medium text-text aria-[current=page]:font-bold"
        >
          <span>{item.label}</span>
        </Link>
      </li>
    ));
  }

  return (
    <div className="lg:hidden">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={label}
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
        className="site-header-icon"
      >
        <Menu size={21} aria-hidden="true" />
      </button>
      <dialog
        ref={dialog}
        id="mobile-menu"
        aria-labelledby="mobile-menu-title"
        className="store-mobile-drawer"
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="min-h-full">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <h2 id="mobile-menu-title" className="font-bold text-text">
              {label}
            </h2>
            <button
              type="button"
              aria-label={closeLabel}
              className="store-icon store-icon--quiet"
              autoFocus
              onClick={() => dialog.current?.close()}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <nav aria-label={label} className="px-2 py-3">
            <ul>{links(items)}</ul>
            {categories.length > 0 && (
              <>
                <p className="store-meta mt-2 border-t border-border px-3 pt-3 font-semibold">
                  {categoriesLabel}
                </p>
                <ul>{links(categories)}</ul>
              </>
            )}
          </nav>
          <div className="border-t border-border px-4 py-2">{children}</div>
        </div>
      </dialog>
    </div>
  );
}
