import assert from "node:assert/strict";
import { chromium } from "playwright";
import pg from "pg";
import { mkdir } from "node:fs/promises";

const base = new URL(process.env.BASE_URL);
const database = new URL(process.env.DATABASE_URL);
assert.ok(
  ["localhost", "127.0.0.1"].includes(base.hostname) &&
    database.hostname === "127.0.0.1" &&
    database.pathname === "/industrial_shop_test",
);
const db = new pg.Client({ connectionString: database.href });
await db.connect();
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
const folder = ".local/checks/custom";
await mkdir(folder, { recursive: true });
try {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 120));
  });
  const visit = async (path) => {
    await page.goto(new URL(path, base).href, { waitUntil: "networkidle" });
    assert.equal(await page.locator('a[href$="/login"],a[href$="/account"],a[href$="/register"]').count(), 0);
  };
  for (const locale of ["fa", "en", "zh-CN"]) {
    for (const width of [375, 1024, 1440]) {
      await page.setViewportSize({ width, height: 820 });
      await visit("/" + locale + "/contact");
      await page.locator("html.lenis").waitFor({ timeout: 3000 });
      await page.locator(".editorial-contact-jump").click();
      await page.waitForFunction(
        () => {
          const y = document.querySelector("#contact-form").getBoundingClientRect().top;
          return y >= document.querySelector("header").getBoundingClientRect().bottom && y < 120;
        },
        null,
        { timeout: 3000 },
      );
      await page.waitForFunction(() => !document.documentElement.classList.contains("lenis-scrolling"));
      await page.locator("#contact-message").hover();
      await page.mouse.wheel(0, 3500);
      await page.locator("html.lenis-smooth").waitFor({ timeout: 3000 });
      await page.waitForFunction(
        () => scrollY + innerHeight >= document.documentElement.scrollHeight - 2,
        null,
        { timeout: 3000 },
      );
      assert.ok(
        await page.evaluate(() => {
          const values = [...document.querySelectorAll(".footer-office dd")].map(
            (d) => d.getBoundingClientRect()[document.dir === "rtl" ? "right" : "left"],
          );
          return (
            Math.max(...values) - Math.min(...values) < 1 &&
            document.documentElement.scrollWidth <= innerWidth
          );
        }),
      );
      assert.equal(await page.locator(".footer-credits a").getAttribute("href"), "https://yinghaico.com");
      await page.screenshot({ path: folder + "/" + locale + "-" + width + ".png" });
      await page.waitForFunction(() => !document.documentElement.classList.contains("lenis-scrolling"));
      await page.keyboard.press("Home");
      await page.waitForFunction(() => scrollY < 2);
    }
    console.log("PASS", locale, "contact jump, wheel, keyboard, footer columns, hidden login");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("html.lenis").waitFor({ state: "detached", timeout: 3000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("html.lenis").waitFor({ timeout: 3000 });
  await visit("/en/custom-order");
  for (const [name, value] of Object.entries({
    material: "Sheet",
    grade: "316L",
    dimensions: "2 × 1250 × 2500 mm",
    quantity: "10.5",
  })) {
    await page.locator("main [name=" + name + "]").fill(value);
  }
  await page.locator("select[name=unit]").selectOption("piece");
  assert.equal(await page.locator("[name=quantity]").evaluate((el) => el.validity.stepMismatch), true);
  await page.locator("select[name=unit]").selectOption("kg");
  await page.locator("main button[type=submit]").click();
  for (const [key, val] of Object.entries({
    name: "Custom QA",
    email: "test@example.com",
    phone: "+982155554444",
  })) {
    await page.locator("main [name=" + key + "]").fill(val);
  }
  await page.locator("header a[hreflang=fa]:visible").click();
  await page.waitForFunction(() => document.querySelector("[name=grade]")?.value === "316L");
  assert.equal(await page.locator("[name=quantity]").inputValue(), "10.5");
  await page.locator("main button[type=submit]").click();
  await page.locator(".quote-review").waitFor();
  assert.ok((await page.locator(".quote-review").innerText()).includes("316L"));
  await page.locator("main button[type=submit]").click();
  await page.waitForURL("**/fa/rfq/success?*");
  const number = new URL(page.url()).searchParams.get("n");
  const { rows } = await db.query(
    "select i.* from rfq_items i join rfqs r on r.id=i.rfq_id where r.number=$1",
    [number],
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].sku_snapshot, "CUSTOM:STEEL");
  assert.equal(rows[0].name_snapshot, "Sheet · 316L · 2 × 1250 × 2500 mm");
  assert.equal(Number(rows[0].quantity), 10.5);
  assert.equal(rows[0].unit_price_minor, null);
  assert.deepEqual(errors, []);
  console.log("PASS custom order draft, units, guest submission, receipt and database snapshot");
} finally {
  await browser.close();
  await db.end();
}
