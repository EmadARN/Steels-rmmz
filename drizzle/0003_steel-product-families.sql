INSERT INTO categories (slug, sort, name_en, name_fa, name_zh, description_en, description_fa, description_zh)
VALUES
  ('stainless-coils', 2, 'Stainless Steel Coil', 'کویل استنلس استیل', '不锈钢卷材', 'Stainless coil by grade, thickness and finish', 'کویل استیل بر اساس گرید، ضخامت و پرداخت سطح', '按牌号、厚度和表面处理选购不锈钢卷'),
  ('stainless-welded-pipes', 4, 'Welded Stainless Steel Pipe', 'لولهٔ درزدار استنلس استیل', '不锈钢焊接管', 'Welded stainless pipe by outside diameter, wall thickness and standard', 'لولهٔ درزدار استیل بر اساس قطر خارجی، ضخامت جداره و استاندارد', '按外径、壁厚和标准选购不锈钢焊接管'),
  ('stainless-seamless-pipes', 5, 'Seamless Stainless Steel Pipe', 'لولهٔ بدون درز استنلس استیل', '不锈钢无缝管', 'Seamless stainless pipe by outside diameter, wall thickness and standard', 'لولهٔ بدون درز استیل بر اساس قطر خارجی، ضخامت جداره و استاندارد', '按外径、壁厚和标准选购不锈钢无缝管')
ON CONFLICT (slug) DO NOTHING;
--> statement-breakpoint
UPDATE categories SET name_en = 'Stainless Steel Sheet', name_fa = 'شیت استنلس استیل', name_zh = '不锈钢板材'
WHERE slug = 'stainless-sheets';
--> statement-breakpoint
UPDATE products AS product SET category_id = target.id
FROM categories AS source, categories AS target
WHERE product.category_id = source.id AND source.slug = 'stainless-sheets'
  AND product.family = 'coil' AND target.slug = 'stainless-coils';
--> statement-breakpoint
WITH pipe_methods AS (
  SELECT value.product_id, min(lower(btrim(value.value_text))) AS method
  FROM product_attribute_values AS value
  JOIN attributes AS attribute ON attribute.id = value.attribute_id
  WHERE attribute.key = 'manufacturing_method'
  GROUP BY value.product_id
)
UPDATE products AS product SET category_id = target.id
FROM categories AS target
WHERE product.category_id = (SELECT id FROM categories WHERE slug = 'stainless-pipes')
  AND target.slug = CASE
    WHEN product.demo AND product.sku = 'SS-PIPE-304-2-10' THEN 'stainless-welded-pipes'
    WHEN product.demo AND product.sku = 'SS-PIPE-316L-4-40' THEN 'stainless-seamless-pipes'
    WHEN (SELECT method FROM pipe_methods WHERE product_id = product.id) IN ('welded', 'erw', 'efw', 'درزدار', 'جوشی', '焊接') THEN 'stainless-welded-pipes'
    WHEN (SELECT method FROM pipe_methods WHERE product_id = product.id) IN ('seamless', 'بدون درز', 'مانیسمان', '无缝') THEN 'stainless-seamless-pipes'
  END;
--> statement-breakpoint
UPDATE product_images SET url = '/images/steel-coil-editorial.webp'
WHERE url = '/images/products/sheet.jpg' AND product_id IN (
  SELECT id FROM products WHERE demo AND sku = 'SS-COIL-304-10'
);
--> statement-breakpoint
UPDATE product_images SET url = '/images/products/welded-pipe.webp'
WHERE url = '/images/products/pipe.jpg' AND product_id IN (
  SELECT id FROM products WHERE demo AND sku = 'SS-PIPE-304-2-10'
);
--> statement-breakpoint
UPDATE products SET is_published = false
WHERE is_published AND (family = 'profile' OR category_id IN (SELECT id FROM categories WHERE slug = 'stainless-profiles'));
--> statement-breakpoint
UPDATE categories SET is_active = false WHERE slug IN ('stainless-pipes', 'stainless-profiles');
