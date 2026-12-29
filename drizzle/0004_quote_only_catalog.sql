-- Keep publication flags and existing quotations unchanged.
UPDATE products SET price_mode = 'quote', indicative_price_minor = NULL
WHERE demo AND (price_mode <> 'quote' OR indicative_price_minor IS NOT NULL);
--> statement-breakpoint
UPDATE product_translations AS t SET
  name = regexp_replace(t.name, ' ([(]Demo[)]|[(]داده آزمایشی[)])$|（演示）$', ''),
  seo_title = regexp_replace(t.seo_title, ' ([(]Demo[)]|[(]داده آزمایشی[)])$|（演示）$', ''),
  summary = regexp_replace(t.summary, ' Demo product — not verified stock[.]$| محصول آزمایشی — موجودی تأیید نشده[.]$|演示产品，非真实库存。$', ''),
  description = regexp_replace(t.description, ' Demo product — not verified stock[.]$| محصول آزمایشی — موجودی تأیید نشده[.]$|演示产品，非真实库存。$', ''),
  seo_description = regexp_replace(t.seo_description, ' Demo product — not verified stock[.]$| محصول آزمایشی — موجودی تأیید نشده[.]$|演示产品，非真实库存。$', '')
FROM products AS p WHERE p.id = t.product_id AND p.demo;
--> statement-breakpoint
UPDATE product_images AS i SET alt = regexp_replace(i.alt, ' [(]Demo[)]$', '')
FROM products AS p WHERE p.id = i.product_id AND p.demo AND i.alt LIKE '% (Demo)';
--> statement-breakpoint
UPDATE categories SET
  description_en = regexp_replace(description_en, ' — demo data$', ''),
  description_fa = regexp_replace(description_fa, ' — داده آزمایشی$', ''),
  description_zh = regexp_replace(description_zh, '（演示数据）$', '')
WHERE description_en LIKE '% — demo data' OR description_fa LIKE '% — داده آزمایشی' OR description_zh LIKE '%（演示数据）';
--> statement-breakpoint
UPDATE settings SET value = '' WHERE key = 'contact.email' AND value = 'sales@example.com';
