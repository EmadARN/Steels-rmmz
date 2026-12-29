import { expect, it } from "vitest";
import { CATEGORIES, DEMO_PRODUCTS } from "@/db/seed-data";
import { getDict, LOCALES } from "@/i18n";
it("keeps catalog copy free of fixture labels and preset prices", () => {
  for (const item of DEMO_PRODUCTS) {
    expect(item).not.toHaveProperty("price");
    expect(item).not.toHaveProperty("priceMode", "indicative");
  }
  for (const record of [...CATEGORIES, ...DEMO_PRODUCTS]) {
    expect(Object.values(record).join(" ")).not.toMatch(/demo|آزمایشی|نمایشی|演示|\?{3}/i);
  }
});
it.each(LOCALES)("shows only quotation messaging in %s", (locale) => {
  const { prod, cart, cat } = getDict(locale);
  expect(prod.quote_only).toBeTruthy();
  expect(cart.quote_note).toBeTruthy();
  expect(cat).not.toHaveProperty("sort_price_asc");
  expect(cat).not.toHaveProperty("sort_price_desc");
  expect(cart).not.toHaveProperty("indicative_note");
});
