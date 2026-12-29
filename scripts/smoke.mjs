// HTTP smoke checks against a running app. Usage: node scripts/smoke.mjs [baseURL]
const base = process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3000";
const locales = ["en", "fa", "zh-CN"];
const publicPaths = ["", "/catalog", "/about", "/contact", "/custom-order", "/cart"];
const checks = [
  ["/", [307, 308]],
  ...locales.flatMap((locale) => publicPaths.map((path) => [`/${locale}${path}`, [200]])),
  ["/en/rfq/success", [307]],
  ["/robots.txt", [200]],
  ["/sitemap.xml", [200]],
  ...locales.flatMap((locale) =>
    ["admin", "account", "login", "register", "forgot-password", "reset-password"].map((path) => [
      "/" + locale + "/" + path,
      [303],
    ]),
  ),
  ["/api/auth/get-session", [404]],
  ["/does-not-exist", [307]],
  ["/en/does-not-exist", [404]],
];
let fail = 0;
for (const [path, ok] of checks) {
  try {
    const r = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(30000) });
    const body = await r.text();
    const good =
      ok.includes(r.status) &&
      (r.status === 303
        ? new URL(r.headers.get("location"), base).pathname === "/" + path.split("/")[1]
        : r.status === 307
          ? Boolean(r.headers.get("location"))
          : !body.includes('id="__next_error__"'));
    if (!good) fail++;
    console.log(`${good ? "PASS" : "FAIL"} ${r.status} ${path}`);
  } catch (e) {
    fail++;
    console.log(`FAIL ERR ${path} :: ${e.message}`);
  }
}
// content assertions
const sitemap = await (await fetch(base + "/sitemap.xml")).text();
const productPath = sitemap.match(/<loc>[^<]*?(\/en\/product\/[^<]+)<\/loc>/)?.[1];
if (productPath) {
  const response = await fetch(base + productPath);
  const pdp = await response.text();
  if (!response.ok || !pdp.includes("application/ld+json") || !/hreflang=/i.test(pdp)) {
    console.error("FAIL product metadata", productPath);
    fail++;
  }
} else console.warn("No published product in sitemap. Product metadata check skipped.");
for (const locale of locales) {
  const body = await (await fetch(`${base}/${locale}`)).text();
  const html = body.match(/<html[^>]*>/)?.[0] ?? "";
  const good = html.includes(`lang="${locale}"`) && html.includes(`dir="${locale === "fa" ? "rtl" : "ltr"}"`);
  console.log(`${good ? "PASS" : "FAIL"} ${locale} language and direction`);
  if (!good) fail++;
}
if (fail) {
  console.error(`SMOKE FAILED: ${fail} check(s)`);
  process.exit(1);
}
console.log("SMOKE OK");
