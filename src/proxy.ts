import { panelsEnabled } from "@/lib/panels";
// Saved locale + redirect for unprefixed paths. Next 16 "proxy" convention.
import { NextRequest, NextResponse } from "next/server";
import { LOCALES } from "@/i18n/config";
import { preferredLocale } from "@/i18n/routing";

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const matched = LOCALES.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (
    matched &&
    !panelsEnabled() &&
    /^\/(admin|account|login|register|forgot-password|reset-password)(?:\/|$)/.test(
      pathname.slice(matched.length + 1),
    )
  ) {
    const url = req.nextUrl.clone();
    url.pathname = "/" + matched;
    url.search = "";
    return NextResponse.redirect(url, 303);
  }
  if (matched) {
    const headers = new Headers(req.headers);
    headers.set("x-store-locale", matched);
    return NextResponse.next({ request: { headers } });
  }
  if (pathname.startsWith("/_next") || pathname.startsWith("/api") || /\.[a-z0-9]+$/i.test(pathname))
    return NextResponse.next();
  const locale = preferredLocale(req.cookies.get("ib2b_locale")?.value);
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/:locale(en|fa|zh-CN)/:path*", "/((?!_next|api|.*\\..*).*)"],
};
