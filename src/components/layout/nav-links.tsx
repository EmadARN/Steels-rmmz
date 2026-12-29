"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string };

export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <ul className="store-nav-links">
      {items.map(({ href, label }) => {
        const current = pathname === href;
        const section = href.endsWith("/catalog") && pathname.includes("/product/");
        return (
          <li key={href}>
            <Link href={href} aria-current={current ? "page" : section ? "location" : undefined}>
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
