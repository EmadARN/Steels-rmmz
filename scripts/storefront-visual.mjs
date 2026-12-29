import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const phase = process.argv[2];
if (!["before", "after"].includes(phase)) throw new Error("Pass before or after.");
const base = process.env.BASE_URL ?? "http://localhost:3000";
const output = `${process.env.STOREFRONT_ARTIFACTS ?? ".local/checks/storefront"}/${phase}`;
const axeSource =
  process.env.STOREFRONT_AXE === "1"
    ? createRequire(import.meta.url).resolve("axe-core/axe.min.js")
    : undefined;
const product = "/product/stainless-sheet-304-1-5mm";
const routes = {
  home: "",
  catalog: "/catalog",
  filtered: "/catalog?grade=304&sort=name",
  product,
  cart: "/cart",
  about: "/about",
  contact: "/contact",
  login: "/login",
  register: "/register",
  recovery: "/forgot-password",
  reset: "/reset-password",
  confirmation: "/rfq/success",
  empty: "/catalog?q=__no_matches__",
  missing: "/product/__missing__",
};
const viewports = { desktop: [1440, 1000], tablet: [768, 1024], mobile: [375, 812] };
const additional = Object.fromEntries(
  [320, 360, 390, 414, 480, 640, 820, 1024, 1280, 1536, 1920, 2560, 3840].map((width) => [
    `w${width}`,
    [width, width < 768 ? 844 : width < 1920 ? 900 : 1080],
  ]),
);
additional.landscape = [844, 390];
additional.intermediate = [1180, 820];
const locales = { en: "ltr", fa: "rtl", "zh-CN": "ltr" };
const browser = await chromium.launch(
  process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {},
);
const report = [];
await mkdir(output, { recursive: true });

try {
  for (const [viewport, [width, height]] of Object.entries(
    phase === "after" ? { ...viewports, ...additional } : viewports,
  )) {
    const themes = viewport in viewports ? ["light", "dark"] : ["light"];
    for (const theme of themes) {
      const context = await browser.newContext({
        viewport: { width, height },
        colorScheme: theme,
        reducedMotion: "reduce",
      });
      await context.addInitScript(() => {
        window.storefrontMetrics = { lcp: 0, cls: 0 };
        new PerformanceObserver((list) => {
          window.storefrontMetrics.lcp = list.getEntries().at(-1)?.startTime ?? 0;
        }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.storefrontMetrics.cls += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await Promise.all(
        Object.entries(locales).map(async ([locale, dir]) => {
          const page = await context.newPage();
          let errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          page.on("response", (response) => {
            if (response.status() >= 400 && response.request().resourceType() !== "document") {
              errors.push(`${response.status()} ${new URL(response.url()).pathname}`);
            }
          });
          const representative =
            theme === "light" ? ["home", "catalog", "product", "cart", "login"] : ["home", "catalog"];
          const cases = Object.entries(routes).filter(
            ([name]) => (viewport in viewports && theme === "light") || representative.includes(name),
          );
          for (const [name, route] of cases) {
            errors = [];
            const file = `${locale}-${viewport}-${theme}-${name}`;
            try {
              const response = await page.goto(`${base}/${locale}${route}`, {
                waitUntil: "load",
                timeout: 45000,
              });
              if (phase === "after" && name === "confirmation") {
                await page.waitForURL(`${base}/${locale}/cart`, { waitUntil: "load" });
              }
              await page.locator("[data-storefront-loading]").waitFor({ state: "detached", timeout: 12000 });
              await page.evaluate(async () => {
                await document.fonts.ready;
                await Promise.all(
                  [...document.images]
                    .filter((img) => img.getBoundingClientRect().top < innerHeight)
                    .map((img) => img.decode().catch(() => {})),
                );
                await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
              });
              const details = await page.evaluate(() => ({
                lang: document.documentElement.lang,
                dir: document.documentElement.dir,
                dark: document.documentElement.classList.contains("dark"),
                colorScheme: getComputedStyle(document.documentElement).colorScheme,
                overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
                headings: document.querySelectorAll("main h1").length,
                title: document.querySelector("main h1")?.textContent,
                ttfb: Math.round(performance.getEntriesByType("navigation")[0]?.responseStart ?? 0),
                ...window.storefrontMetrics,
              }));
              await page.screenshot({
                path: `${output}/${file}.png`,
                animations: "disabled",
                fullPage: name === "home" && viewport in viewports,
              });
              let accessibility;
              if (axeSource && (viewport === "mobile" || viewport === "desktop")) {
                await page.addScriptTag({ path: axeSource });
                accessibility = await page.evaluate(async () => {
                  const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
                  const result = await window.axe.run({ runOnly: tags });
                  return result.violations.map(({ id, impact, nodes }) => ({
                    id,
                    impact,
                    nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
                  }));
                });
              }
              report.push({
                file,
                status: response?.status(),
                expectedLang: locale,
                expectedDir: dir,
                ...details,
                accessibility,
                errors,
              });
            } catch (error) {
              report.push({ file, errors: [...errors, error.message] });
            }
          }
          await page.close();
        }),
      );
      await context.close();
      console.log(`Captured ${viewport} ${theme}`);
    }
  }
  const failures = report.filter(
    (r) =>
      r.errors.length ||
      r.accessibility?.length ||
      r.overflow ||
      r.lang !== r.expectedLang ||
      r.dir !== r.expectedDir ||
      r.headings !== 1 ||
      /\?{3,}/u.test(r.title ?? "") ||
      (phase === "after" ? r.dark || r.colorScheme !== "light" : r.dark !== r.file.includes("-dark-")) ||
      (r.status !== 200 && !(r.status === 404 && r.file.endsWith("-missing"))),
  );
  console.log(
    JSON.stringify({
      captures: report.length,
      accessibilityScans: report.filter((row) => row.accessibility).length,
      failures: failures.map(({ file, errors, overflow, headings, accessibility }) => ({
        file,
        errors,
        overflow,
        headings,
        rules: accessibility?.map(({ id }) => id),
      })),
    }),
  );
  if (failures.length) process.exitCode = 1;
} finally {
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
