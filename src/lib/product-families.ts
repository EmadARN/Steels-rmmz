export const productFamilies = {
  sheet: { category: "stainless-sheets", image: "/images/products/sheet-stack.webp" },
  coil: { category: "stainless-coils", image: "/images/products/steel-coil.webp" },
  bar: { category: "stainless-bars", image: "/images/products/round-bars.webp" },
  weldedPipe: { category: "stainless-welded-pipes", image: "/images/products/welded-pipe.webp" },
  seamlessPipe: { category: "stainless-seamless-pipes", image: "/images/products/seamless-pipes.webp" },
} as const;

export type ProductFamily = keyof typeof productFamilies;

export const pipeCategories = [
  "stainless-pipes",
  productFamilies.weldedPipe.category,
  productFamilies.seamlessPipe.category,
];

// Resolve the original built-in assets for catalogs seeded before the photography update.
// Keep supplier uploads and external image URLs unchanged.
const originalImages = new Map([
  ["/images/products/sheet.jpg", productFamilies.sheet.image],
  ["/images/products/bar.jpg", productFamilies.bar.image],
  ["/images/products/pipe.jpg", productFamilies.seamlessPipe.image],
  ["/images/steel-coil-editorial.webp", productFamilies.coil.image],
  ["/images/products/profile-illustration.webp", "/images/products/box-profiles.webp"],
]);

export function catalogImage(url: string) {
  return originalImages.get(url) ?? url;
}
