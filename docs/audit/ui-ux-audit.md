# UI/UX Audit — 2026-11-23
Evidence: code inspection + rendered screenshots (mobile/tablet/desktop, this session) + e2e form probes.

## Design system & consistency
- Central `docs/architecture/design-system.md`; Tailwind v4 v4-first, CSS variables for brand palette (brand/brand-fg/surface/border tokens seen in utilities), single brand accent `#0f4c81`-family, consistent radius (`rounded-xl/2xl`), `bg-surface` cards + `border-border`.
- Icons via `lucide-react` consistently; no emoji icons in UI (chrome), Persian copy uses native RTL typography.
- Focus-visible affordances on interactive elements; skip link visible on focus. ✅

## Visual verification (this session)
- Persian home mobile (390 px): RTL mirrors correctly, hero legible, CTAs thumb-sized, hamburger nav renders; no horizontal overflow measured on fa/en × home/catalog/PDP/contact at 390/820/1440 (12/12 `scrollWidth - clientWidth = 0`). ✅
- Persian home desktop (1440 px): top utility bar (locale switcher fa/en/中文 + Toggle theme), search with RTL placeholder, hero + 2 CTAs, product families grid. ✅
- Mobile anonymous `/en/admin`: renders sign-in card (not data) — correct behavior, visually clean. ✅
- Contact form (`/fa/contact`): name/email/message + submit renders, success/error banners implemented, honeypot hidden (off-screen) field. Submitted successfully and banner appeared. ✅
- Global 404 & global-error: trilingual, centered, brand-accent retry button; no raw stack traces. ✅
- Proforma invoice: print-aware (`@media print` hides header/footer/nav/`.print:hidden`), settings-driven bank block with explicit missing-settings warning banner (honest degradation, not a fake bank account). ✅

## Interaction quality
- 🟡 Many admin actions are plain `<form>` POSTs with `?ok=…/?err=…` query banners — robust without JS, but no optimistic UI/spinners; acceptable for back-office.
- 🟡 Theme toggle exists ("theme_toggle" key, utility bar button); dark-theme completeness not systematically verified — spot-tested light theme only this session.
- 🟡 Search placeholder advertises "Search products, grades, standards, SKU…" — actual search is substring match; fine at demo scale, see missing-features #15.
- ✅ Forms use labels (settings, auth, contact, RFQ); `password-form` shows inline errors; auth pages keep layout stable (Suspense boundary for reset token).

## Usability / honesty of content
- Demo notice "Demo catalog — all products are illustrative until verified." is prominently exposed in footer + dict (`common.demo_note`) ✅ — good: UI does not pretend verified stock.
- Indicative pricing disclaimer on cart (`cart.indicative_note`) matches the no-auto-price product model ✅.
- Empty states: catalog empty (`cat.empty` + hint), account RFQs/orders (`acct.none`), contacts list, cart empty → all present ✅.
- 🟠 Invoice inherits settings from DB; if bank settings are placeholders, proforma prints placeholders with a warning banner — by design honest, but must be filled before real use.

## RTL/LTR specifics
- Logical properties used (`start`/`end` in spacing, e.g. `focus:start-2`), search/nav mirror correctly, numbers/LTR tech tokens (grades, SKUs) render inline in RTL without bidi breakage observed in screenshots. ✅
- 🟡 Mixed Persian + Latin SKU strings can reorder in some fonts — no systematic bidi audit with actual screen readers.

## Gaps
- No automated visual regression (screenshot diffing) in CI.
- No WCAG contrast measurement; no axe/Lighthouse run committed.
- No focus-trap verification on modals (none exist — good) / mobile menu keyboard behavior unverified.
- Dark theme QA deferred; prefers-reduced-motion not explicitly honored anywhere (no heavy animations present, though).
