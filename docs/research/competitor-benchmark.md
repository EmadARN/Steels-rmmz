# Competitor Benchmark — Industrial B2B Steel & Steel Products

- Date of examination: **2026-11-23** (Asia/Tehran)
- Method: public pages fetched over HTTPS (no login, no paywalled content). HTML/CSS inspected where served. No competitor assets, text, or marks are reused.
- Classification vocabulary: **Direct competitor** (same products/region/model) · **Adjacent** (overlapping products, different model) · **Reference** (pattern source, different market)
- Limitation: LinkedIn company pages were **not** examined (public scraping blocked/auth-gated in this environment; no claims are made about their content). Screenshots were not captured; evidence = fetched HTML/CSS.

## 1. Direct competitor — Titan Steel Hub (titansteelhub.com) · Direct competitor (Iran, stainless/steel, content-led trading)

- Stack signal: Next.js (`/_next/image`, hashed CSS chunks), Persian-first (`lang=fa`), dark-navy visual identity.
- **Palette extracted from served CSS/HTML (not invented):**
  - Deep navy primary: `#021D49` (inline `background`/`color` in HTML)
  - Near-black navy: `#010917` (8 uses), `#040E21`
  - Slate mid: `#39436B` (6 uses, also in `linear-gradient(135deg,#39436b66,…)`), `#404A5D` (5 uses)
  - Panel/border grays: `#2B344A`, `#1B2436`, `#0D1929`, `#081122`, `#0A121D`
  - Neutral scale (Tailwind-like): `#111827` `#374151` `#4B5563` `#6B7280` `#9CA3AF` `#D1D5DB` `#E5E7EB` `#F3F4F6`
  - Accents: success green `#00A86B`; muted mauve `#686D8E` / `#989BB2` (decorative)
  - Overall: a very dark, low-saturation navy scheme — distinctive but darker/less accessible for body text than ideal.
- Hero/positioning: «تایتان، پیوند فولاد و زندگی» ("Titan, the bond of steel and life"); ~3 decades in Iran's steel market; B2B content-led trading; no visible public prices or cart; products reached via «مشاهده» category cards.
- Product families shown: ورق استنلس استیل (stainless sheet), میلگرد استنلس استیل (round bar), پروفیل (profile), لوله (pipe), ورق فنری (spring/hardened strip), ورق خام پرکربن نورد گرم/سرد (hot/cold-rolled high-carbon HR/CR sheet), رول و صفحه فسفر برنز (phosphor bronze coil/sheet), تسمه (strip).
- Content strategy: strong editorial blog with technical long-form articles (e.g. stainless profile alloy composition); brand manifesto sections (منش/نگرش/گوهره برند).
- SEO observations: clean category URLs, Persian slugs, OG image present; product prices **absent** from public HTML → structured-data Offer eligibility not met; heavy media weight on homepage.
- Strengths: trusted navy identity; category-first IA; depth of technical content; clear heritage positioning.
- Weaknesses: PR-heavy homepage, slow first impression; no instant quote/config UX; fa-only (no en/zh-CN); prices/stock invisible; dark palette risks contrast/accessibility issues.
- Adapt: blue family as **starting reference**, heritage/trust storytelling, technical blog. Avoid: PR-wall homepage, invisible pricing for quote-only items without clear "قیمت: استعلام" affordance, fa-only.

## 2. Iranian competitors

### ahanonline.com — Adjacent (Iran, B2C/B2B steel retailer + price lists)
- WooCommerce-style catalog; live-ish daily price tables in **Rial** per category (تیرآهن، میلگرد، نبشی، لوله، ورق، پروفیل، مفتولی); «مشاهده قیمت» per item; buy-on-credit (خرید اعتباری) option; category grid with product imagery.
- Strengths: price transparency; huge category coverage; repeat daily-price SEO pattern. Weaknesses: extremely cluttered, repeated DOM blocks, tables optimized for SEO not readability; weak technical filtering (no grade/standard/dimensions filtering); slow, dense pages.
- Adapt: daily price-table SEO pattern (optional, only with verified prices), Rial/Toman awareness in RTL UI. Avoid: clutter, keyword-stuffed repeated blocks.

### ahantime.com — Direct competitor / strong B2B reference (Iran, steel marketplace, proforma-first)
- «بازار هوشمند آهن و فولاد»; 938 products from 67 factories; **explicitly no online payment** — proforma invoice issued instantly for priced items, otherwise expert calls; weight calculators; factory comparison; AI consultant positioned on real site prices; names LC financing for bulk.
- Strengths: honest B2B workflow (proforma → expert finalizes), engineering tools (weight calc), factory-level price comparison — very close to our required RFQ/proforma flow. Weaknesses: heavy video/motion homepage; price numerals hard to verify statically; AI claims unverifiable.
- **Key takeaway:** our quotation/proforma/manual-transfer design is validated by the dominant Iranian B2B pattern.

### ahanspot.com — Adjacent (Iran, price-list + phone sales)
- WordPress theme; category grid (میلگرد، تیرآهن، نبشی، ناودانی، پروفیل، شمش، لوله، مفتولی، ورق), factory directory pages, Persian blog; visible notice «اطلاعیه واگذاری سایت» (site offered for sale) and placeholder phone 02100000000.
- Strengths: simple; factory landing pages. Weaknesses: dated, low trust (placeholder contacts, sale notice), no self-service. Avoid mostly;참고 only for factory-directory pattern.

### ahanzone.com — Adjacent/reference (Iran, marketplace + compare sellers)
- Next.js; catalog per category with technical buying guides; **compare/request-quote from active sellers** instead of cart; manufacturers directory (آریان فولاد، ظفر بناب، ذوب آهن اصفهان…); free tools (وزن آهن calculator); heavy programmatic-SEO structure (category pages, factory pages, guides, news).
- Strengths: programmatic SEO architecture at scale; transparent "request quote from sellers" UX; content+tool moat. Weaknesses: not a single-seller checkout; conversion ends at phone contact.
- Adapt: programmatic category/factory page architecture, calculators, guide content, RFQ CTA. Avoid: multi-seller marketplace model (we are a single seller with sales team).

## 3. International references

### mcmaster.com — Reference (US, industrial supply, benchmark)
- Category-first megamenu (Fastening, Pipe/Tubing, Raw Materials…); **certificate-filtered results** («Products with Material Certificates» filter!); cut-to-size purchasing; deep parametric attributes; search-first.
- Adapt: attribute-driven filtering incl. certificate availability flag; parametric spec tables; search prominence.

### metalsupermarkets.com — Reference (US/CA, small-quantity metals)
- «Any Metal. Any Size.»; 8,000+ types/shapes/grades; buy cut sizes online, no minimums; store finder; 40-year trust.
- Adapt: clear value-proposition hero; buy-by-dimension framing; trust stats (only if verified for us).

### ryerson.com — Reference (US, metals distribution + processing)
- Shape-guided selection IA: «What shape are you looking for?» (Sheet/Plate/Coil, Bar, Structural, Tube & Pipe…) → grade → processing services (cutting, fabrication); 70,000+ SKUs.
- Adapt: shape/family-first guided discovery; processing-services section pattern.

## 4. Comparison matrix

| Reference | Model | Public price | Online pay | RFQ/proforma | Tech filters | Content/SEO | Multilang | Dark mode |
|---|---|---|---|---|---|---|---|---|
| titansteelhub | Single seller, content-led | No | No | Implied (contact) | Category-level | Strong blog | fa | Dark-ish |
| ahanonline | Retail/list | Yes (daily) | Yes (online/credit) | No | Weak | Thin/repeated | fa | No |
| ahantime | Marketplace/proforma-first | Yes (indicative) | **No** | **Yes (instant proforma)** | Medium (factory) | Strong tools | fa | No |
| ahanspot | List + phone | Yes | No | Phone | Weak | Blog | fa | No |
| ahanzone | Marketplace | Indicative | No | Yes (sellers) | Medium | **Strong programmatic** | fa | No |
| mcmaster | Single seller | Yes | Yes | No | **Excellent (params + certs)** | Strong | en | No |
| metalsupermarkets | Single seller | Yes | Yes | Quote for custom | Good | Good | en/fr | No |
| ryerson | Single seller + processing | Quote/portal | Yes | Quote | **Shape-guided** | Good | en | No |

## 5. Differentiated design strategy (ours)

1. **Lead with technical clarity**: parametric spec tables, grade/standard/dimension filters as first-class UI — beyond any Iranian reference, approaching McMaster without its density.
2. **RFQ-first commerce** (validated by ahantime/ahanzone): cart → inquiry → sales-reviewed proforma → manual bank transfer → finance verification. Never auto-paid.
3. **Honest multilingual** en / fa (RTL) / zh-CN — no Iranian competitor offers zh-CN; Titan fa-only.
4. **Trust through evidence**: certificates flag per product (schema + storefront filter), only published when real; verified company claims only.
5. **Performance & accessibility**: WCAG 2.2 AA, dark mode, LCP ≤ 2.5s target — visual quality beyond the flat, cluttered Iranian price sites; restraint over spectacle.
6. **Own identity, not Titan's**: keep Titan's navy as reference but shift hue/saturation, add our own accent system and typographic voice (see decisions.md ADR-008, design-system.md). No copied layouts, copy, or assets.
7. **Programmatic SEO done honestly**: category/grade landing pages with real attribute data and unique FAQs — not thin doorway pages.
