import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { LOCALES } from "@/i18n/config";
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: vi.fn() }, handler: vi.fn() } }));
import { getSession } from "@/lib/guard";
import { GET, POST } from "@/app/api/auth/[...all]/route";
afterEach(() => vi.unstubAllEnvs());

it.each(LOCALES)("returns private routes to the %s storefront", (locale) => {
  vi.stubEnv("PANELS_ENABLED", undefined);
  const base = "https://example.org/" + locale;
  for (const path of [
    "admin",
    "admin/payments/1/doc/2",
    "account/orders/1",
    "login",
    "register",
    "forgot-password",
    "reset-password",
  ]) {
    const response = proxy(new NextRequest(base + "/" + path + "?token=discard"));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(base);
  }
  expect(proxy(new NextRequest(base + "/catalog")).headers.get("location")).toBeNull();
});
it("blocks session reads and auth API requests", async () => {
  vi.stubEnv("PANELS_ENABLED", "false");
  expect(await getSession()).toBeNull();
  for (const handler of [GET, POST])
    expect((await handler(new Request("https://example.org/api/auth/get-session"))).status).toBe(404);
});
