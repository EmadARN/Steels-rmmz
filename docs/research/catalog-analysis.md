# Catalog Analysis — Source-by-Source

- **Status: SOURCE IMAGES NOT YET SUPPLIED.** The workspace contained no photographs at intake (2026-11-23). Per STRICT RULE 2 (never guess), this document records what can be evidenced and reserves sections for each received image.
- Owner action required: place catalog photographs in `/home/user/catalogs/` (any web-safe names). I will then fill the per-image sections below, one per file, without inventing unreadable text.
- Classification tags used throughout: **Verified Company Data** (from our company) · **External Reference Data** (competitor/stock catalog material) · **Unverified Candidate Product** (plausible offering, not confirmed).

## 1. Image inventory (to be completed on receipt)

| # | File | Headings visible | Products/grades/standards | Specs/tables/diagrams | Photography | Unreadable/ambiguous | Classification |
|---|---|---|---|---|---|---|---|
| 1…n | _pending_ | — | — | — | — | — | Unverified Candidate Product |

## 2. Product families implied by the brief (NOT confirmed offerings)

All entries below are **Unverified Candidate Product / External Reference Data** derived only from the client brief and the Titan Steel Hub public catalog (see competitor-benchmark.md §1). None may be published as company stock, manufacture, or certification claims until verified by the company.

### 2.1 Stainless & alloys
- Sheets / plates / coils / strips / round bars — austenitic (e.g., 304/316L families as **reference only**), duplex/super-duplex, nickel alloys (Inconel / Incoloy / Hastelloy / Monel) — **External Reference Data**.
- Relevant model attributes (spec's examples, applicable when real data exists): grade, thickness, width, length, finish, standard, unit of sale; coil: thickness/width/finish; pipe: OD, wall, schedule, length, method, finish, standard; flanges: material, standard, NPS, class, facing.

### 2.2 Piping & engineered products
- Welded/seamless/square stainless pipes; plastic/PTFE-lined pipes; 3PE anti-corrosion pipe; pipe spools & prefabrication; butt-weld and forged fittings; flanges; fasteners & washers; pipe supports/hangers; manholes — **Unverified Candidate Product**.

### 2.3 Industrial equipment & processing
- Pressure vessels; tower internals; composite materials; cladding; weld overlaying; industrial surfacing; corrosion-resistant products — **Unverified Candidate Product**.

### 2.4 Supporting content (presentation reference only)
- Packaging methods, warehouse/manufacturing imagery, QC messaging, comparison tables — useful for layout inspiration; **not** evidence of our capabilities.

## 3. Suitable storefront presentation (recommendation)

- Category → family → type hierarchy (spec §9.2): e.g. `Stainless Pipe › Seamless › 316L › Ø×WT×Length`.
- Product page: hero image + technical overview + structured spec table (attribute groups) + availability badge + "Request quotation" primary CTA (no fake price) + datasheets area (only real files) + applications + FAQ + related categories.
- Filters (backed by real attribute data only): family, grade, standard, OD, wall/schedule, thickness, width, length, finish, availability, certificate availability, price mode (fixed/quote).
- Comparison: same-family only, unit-incompatible attributes clearly labeled "not comparable".

## 4. Required database fields (design anchor; see database.md)

`categories(attribute_groups)` · `products` (family, slug, status, unit, price_mode) · `product_attributes`/`attribute_values` typed (number/text/enum w/ unit) · `product_translations` · `product_media` (alt per locale) · `certificates` (file, type, issuer, valid_to — published only if real) · `standards`, `material_grades` as lookup tables · inventory as **informational** with reservation rules defined in decisions (ADR-013).

## 5. Unknown / unverified (explicit list, to be maintained)

- Which families we actually stock/manufacture/trade; grades & standards we can certify; price list & currency; stock reservation policy; packaging/photo rights; export markets; certificates held; datasheet availability. **None of these may be asserted on the storefront.**

## 6. Recommended filters & comparison features

Autocomplete (name/grade/standard/SKU) · facet counts · certificate flag · availability · "quote-only" vs indicative price toggle · reset chips · mobile drawer · URL state · PostgreSQL `tsvector` + attribute JSONB GIN (see decisions.md ADR-011) · sort (relevance, thickness, grade) · compare tray (≤4, same family).

## 7. Verification checklist before publishing any product

- [ ] Company confirmed it is stocked/traded/manufactured
- [ ] Grade/standard confirmed against a real mill cert or datasheet
- [ ] Unit & packing confirmed
- [ ] Image rights owned; alt text per locale
- [ ] Price mode decided (indicative vs quote-only)
