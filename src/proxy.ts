// Locale negotiation + redirect for unprefixed paths. Next 16 "proxy" convention.
import { NextRequest, NextResponse } from "next/server";

const LOCALES = ["en", "fa", "zh-CN"];
const DEFAULT_LOCALE = "en";

function pickLocale(req: NextRequest): string {
  const cookie = req.cookies.get("ib2b_locale")?.value;
  if (cookie && LOCALES.includes(cookie)) return cookie;
  const accept = req.headers.get("accept-language") ?? "";
  if (/\bfa\b/i.test(accept)) return "fa";
  if (/zh(-cn|-hans|[-;, ]|$)/i.test(accept)) return "zh-CN";
  return DEFAULT_LOCALE;
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (
    pathname.startsWith("/_next") || pathname.startsWith("/api") ||
    /\.[a-z0-9]+$/i.test(pathname) // static files (images, fonts, sitemap.xml, robots.txt handled below)
  ) return NextResponse.next();
  const matched = LOCALES.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (matched) return NextResponse.next();
  const locale = pickLocale(req);
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
