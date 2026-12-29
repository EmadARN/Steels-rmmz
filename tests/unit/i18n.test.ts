import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { DEFAULT_LOCALE, getDict, LOCALES, LOCALE_DIR } from "@/i18n";
import { proxy } from "@/proxy";

describe("three-language routing", () => {
  it.each(["en-US", "zh-CN", "fa-IR", ""])("defaults to Persian for browser language %s", (language) => {
    const response = proxy(
      new NextRequest("http://localhost:3000/", {
        headers: { "accept-language": language },
      }),
    );
    expect(DEFAULT_LOCALE).toBe("fa");
    expect(response.headers.get("location")).toBe("http://localhost:3000/fa");
  });

  it.each([
    ["en", "en"],
    ["zh-CN", "zh-CN"],
    ["de", "fa"],
  ])("handles saved language %s", (saved, expected) => {
    const response = proxy(
      new NextRequest("http://localhost:3000/", {
        headers: { cookie: `ib2b_locale=${saved}` },
      }),
    );
    expect(response.headers.get("location")).toBe(`http://localhost:3000/${expected}`);
  });

  it("preserves paths and filters when redirecting to the saved language", () => {
    const response = proxy(
      new NextRequest("http://localhost:3000/catalog?q=304&sort=name", {
        headers: { cookie: "ib2b_locale=fa", "accept-language": "en-US" },
      }),
    );
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/fa/catalog?q=304&sort=name");
  });

  it.each(["/en", "/fa/catalog", "/zh-CN/contact", "/api/auth/get-session", "/images/hero.jpg"])(
    "does not redirect %s",
    (path) => {
      expect(proxy(new NextRequest(`http://localhost:3000${path}`)).headers.get("location")).toBeNull();
    },
  );

  it("keeps all dictionaries complete and Persian right-to-left", () => {
    function keys(value: object, prefix = ""): string[] {
      return Object.entries(value).flatMap(([key, entry]) =>
        typeof entry === "object" ? keys(entry, `${prefix}${key}.`) : [`${prefix}${key}`],
      );
    }
    for (const locale of LOCALES) expect(keys(getDict(locale))).toEqual(keys(getDict("en")));
    expect(LOCALE_DIR).toEqual({ en: "ltr", fa: "rtl", "zh-CN": "ltr" });
  });
});
