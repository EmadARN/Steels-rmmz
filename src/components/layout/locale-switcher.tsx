"use client";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
const OPTIONS: Array<{ code: Locale; name: string }> = [
  { code: "fa", name: "فارسی" },
  { code: "en", name: "English" },
  { code: "zh-CN", name: "中文" },
];
export function LocaleSwitcher({
  label,
  variant = "compact",
}: {
  label: string;
  variant?: "compact" | "list";
}) {
  return (
    <Suspense fallback={<span aria-hidden="true" className="block min-h-11 min-w-32" />}>
      <LocaleLinks label={label} variant={variant} />
    </Suspense>
  );
}

function LocaleLinks({ label, variant }: { label: string; variant: "compact" | "list" }) {
  const pathname = usePathname() || `/${DEFAULT_LOCALE}`;
  const search = useSearchParams().toString();
  function swap(locale: Locale) {
    const parts = pathname.split("/");
    parts[1] = locale;
    return `${parts.join("/")}${search ? `?${search}` : ""}`;
  }
  return (
    <nav
      aria-label={label}
      className={
        variant === "list" ? "grid justify-items-start" : "flex items-center gap-0.5 text-sm font-semibold"
      }
    >
      {OPTIONS.map((l) => (
        <a
          key={l.code}
          href={swap(l.code)}
          hrefLang={l.code}
          lang={l.code}
          dir={l.code === "fa" ? "rtl" : "ltr"}
          aria-current={pathname.split("/")[1] === l.code ? "true" : undefined}
          onClick={(event) => {
            event.currentTarget.hash = location.hash;
            document.cookie = `ib2b_locale=${l.code}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
          }}
          className="inline-flex min-h-11 min-w-10 items-center justify-center rounded-sm px-2 text-muted hover:bg-brand-subtle aria-[current=true]:font-bold aria-[current=true]:text-text"
        >
          {l.name}
        </a>
      ))}
    </nav>
  );
}
