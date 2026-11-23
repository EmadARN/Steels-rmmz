// HTTP smoke checks against a running app. Usage: node scripts/smoke.mjs [baseURL]
const base = process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3000";
const checks = [
  ["/", [307, 308]], ["/en", [200]], ["/fa", [200]], ["/zh-CN", [200]],
  ["/en/catalog", [200]], ["/fa/catalog", [200]], ["/zh-CN/catalog", [200]],
  ["/en/product/stainless-sheet-304-1-5mm", [200]], ["/fa/product/stainless-sheet-304-1-5mm", [200]],
  ["/en/about", [200]], ["/fa/about", [200]], ["/en/contact", [200]], ["/fa/contact", [200]],
  ["/en/cart", [200]], ["/en/login", [200]], ["/en/register", [200]], ["/en/rfq/success", [200, 404]],
  ["/robots.txt", [200]], ["/sitemap.xml", [200]],
  ["/en/admin", [307, 200]], ["/en/account", [307, 200]],
  ["/does-not-exist", [307]], ["/en/does-not-exist", [404]],
];
let fail = 0;
for (const [path, ok] of checks) {
  try {
    const r = await fetch(base + path, { redirect: "manual" });
    const good = ok.includes(r.status);
    if (!good) fail++;
    console.log(`${good ? "PASS" : "FAIL"} ${r.status} ${path}`);
  } catch (e) { fail++; console.log(`FAIL ERR ${path} :: ${e.message}`); }
}
// content assertions
const pdp = await (await fetch(base + "/en/product/stainless-sheet-304-1-5mm")).text();
const hasLd = pdp.includes("application/ld+json"); const hasHreflang = /hreflang=/i.test(pdp);
console.log(`${hasLd ? "PASS" : "FAIL"} PDP JSON-LD present`); if (!hasLd) fail++;
console.log(`${hasHreflang ? "PASS" : "FAIL"} PDP hreflang present`); if (!hasHreflang) fail++;
const fa = await (await fetch(base + "/fa")).text();
const rtl = /<html[^>]*dir="rtl"/.test(fa); console.log(`${rtl ? "PASS" : "FAIL"} fa is RTL`); if (!rtl) fail++;
if (fail) { console.error(`SMOKE FAILED: ${fail} check(s)`); process.exit(1); }
console.log("SMOKE OK");
