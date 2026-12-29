import { expect, it } from "vitest";
import { catalogImage, productFamilies } from "@/lib/product-families";
import { existsSync } from "node:fs";

it("serves local photography for both legacy and new catalogs", () => {
  for (const path of ["sheet.jpg", "bar.jpg", "pipe.jpg", "profile-illustration.webp"]) {
    const original = "/images/products/" + path;
    expect(catalogImage(original)).not.toEqual(original);
    expect(existsSync("public" + catalogImage(original))).toBe(true);
  }
  expect(catalogImage("/images/steel-coil-editorial.webp")).toBe(productFamilies.coil.image);
  for (const { image } of Object.values(productFamilies)) expect(existsSync("public" + image)).toBe(true);
});

it("preserves uploaded and remote sources", () => {
  for (const url of ["/uploads/product.webp", "https://example.org/images/products/bar.jpg"]) {
    expect(catalogImage(url)).toBe(url);
  }
});
