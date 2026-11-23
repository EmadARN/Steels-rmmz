"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
const LOCALES = [
  { code: "en", label: "EN" },
  { code: "fa", label: "فا" },
  { code: "zh-CN", label: "中文" },
];
export function LocaleSwitcher() {
  const pathname = usePathname() || "/en";
  function swap(locale: string) {
    const parts = pathname.split("/");
    parts[1] = locale;
    return parts.join("/") || `/${locale}`;
  }
  return (
    <nav aria-label="Language" className="flex items-center gap-1 text-xs font-semibold">
      {LOCALES.map((l, i) => (
        <span key={l.code} className="flex items-center gap-1">
          {i > 0 && <span className="text-border">·</span>}
          <Link href={swap(l.code)} className="cursor-pointer rounded px-1.5 py-1 text-muted hover:text-brand">{l.label}</Link>
        </span>
      ))}
    </nav>
  );
}
