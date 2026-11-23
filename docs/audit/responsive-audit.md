# Responsive Audit — 2026-11-23
Method: Playwright viewport probe + screenshots, production build on :3000. This is a layout/overflow audit, **not** a device-lab pass.

## Overflow measurements (documentElement.scrollWidth − clientWidth, px)
| Page | 390×844 mobile | 820×1180 tablet | 1440×900 desktop |
|---|---|---|---|
| /fa (home) | 0 | 0 | 0 |
| /en/catalog | 0 | 0 | 0 |
| /en/product/stainless-sheet-304-1-5mm | 0 | 0 | 0 |
| /fa/contact | 0 | 0 | 0 |
12/12 zero horizontal overflow ✅

## Screenshot evidence (saved under /tmp this session, regenerate anytime)
- `shot-mobile-fa-home.png` — hero, RTL header with hamburger + cart + search below, CTA pair, product-family cards 02/01; legible, no clipped text.
- `shot-desktop-fa-home.png` — utility bar (theme, 中文/fa/en), search RTL, hero with right-aligned RTL copy, 4-up family grid.
- `shot-mobile-admin.png` — anon `/en/admin` correctly shows sign-in (no data) at 390 px.
- `shot-tablet-fa-home.png`, `shot-desktop-admin.png`, `shot-mobile/tablet/desktop-*` — additional captures available in /tmp.

## Behavior notes
- Locale switcher, sign-in/cart/account icons, search bar and nav reflow into stacked mobile layout; desktop gains horizontal nav.
- Product cards grid: 1-up mobile → multi-up desktop (`fam` grid).
- Tables in admin (`products`, `customers`, `users`) use horizontal scroll containers or wrap — spot-checked desktop rendering; 🟠 dense admin tables were **not** verified on 320 px-class devices (smallest tested: 390 px).
- Forms stack to single column on mobile (grid `sm:grid-cols-2` collapses) ✅ by Tailwind responsive classes.
- Print: invoice page hides chrome via `@media print` ✅ (not measured on paper, CSS inspected).

## Not covered / gaps
- No touch-device lab testing (PWA-era gestures, iOS Safari quirks), no landscape-phone check.
- No responsive verification of: account RFQ detail, admin payments review, settings, SEO panel at <768 px (pages compile and serve; layout not visually verified).
- No automated responsive regression (screenshot CI).
- Admin is desktop-first by design; mobile admin is functional but not optimized (expected for back-office).
