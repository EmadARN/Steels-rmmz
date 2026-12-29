// Admin panel smoke: logs in as super-admin (env) and asserts every admin route renders.
const base = process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3000";
const email = process.env.ADMIN_EMAIL,
  password = process.env.ADMIN_PASSWORD;
if (!email || !password) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD");
  process.exit(1);
}
const jar = new Map();
const cookieHeader = () => [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
const store = (res) => {
  for (const c of res.headers.getSetCookie?.() ?? []) {
    const [pair] = c.split(";");
    const i = pair.indexOf("=");
    jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
  }
};
let r = await fetch(base + "/api/auth/sign-in/email", {
  method: "POST",
  headers: { "content-type": "application/json", origin: base },
  body: JSON.stringify({ email, password }),
});
if (r.status !== 200) {
  console.error("admin login failed:", r.status);
  process.exit(1);
}
store(r);
const routes = [
  "/admin",
  "/admin/products",
  "/admin/orders",
  "/admin/quotes",
  "/admin/payments",
  "/admin/users",
  "/admin/settings",
  "/admin/seo",
  "/admin/categories",
  "/admin/customers",
  "/admin/contacts",
];
let fail = 0;
for (const locale of ["en", "fa", "zh-CN"]) {
  for (const route of routes) {
    const res = await fetch(base + `/${locale}${route}`, {
      headers: { cookie: cookieHeader() },
      redirect: "manual",
    });
    const ok = res.status === 200;
    if (!ok) fail++;
    console.log(`${ok ? "PASS" : "FAIL"} ${res.status} /${locale}${route}`);
  }
}
if (fail) {
  console.error(`SMOKE:PANEL FAILED ${fail}`);
  process.exit(1);
}
console.log("SMOKE:PANEL OK");
