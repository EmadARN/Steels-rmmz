# Design system

## Direction
B2B industrial steel supplier: **steel blue** accent (homage to the reference site's steel character,
not a copy — see ADR-008 in `decisions.md`), generous whitespace, technical/datasheet aesthetic,
condensed numeric display for specs.

## Tokens (`src/app/globals.css`)
CSS custom properties, light + dark (`class="dark"` on `<html>`, persisted in `localStorage` `ib2b_theme`,
`prefers-color-scheme` fallback, no-flash inline script):

- surfaces: `--bg`, `--surface`, `--border`, `--text`, `--muted`
- brand: `--brand` (#0f4c81 light / #7db2e3 dark), `--brand-hover`, `--brand-subtle`, `--brand-fg`
- semantic: `--success`, `--warning`, `--error`, `--info`, `--ring`
- Tailwind v4 `@theme` maps these to utilities (`bg-surface`, `text-muted`, `border-border`, …).

## Typography
Self-hosted variable fonts (no external CDN at runtime): **Inter** (Latin) + **Vazirmatn** (Persian),
wired via `next/font/local` from `public/fonts/` (OFL licensed). Persian pages set `lang="fa" dir="rtl"`
and use Vazirmatn; Chinese pages fall back to system Noto-class CJK (not self-hosted; noted).

## Patterns
- Header: top utility bar (contact + language switcher + theme toggle) → logo/search → icon actions → category nav.
- Product cards: photo, demo ribbon, SKU (`.tnum` tabular numerals), price-or-"Quote on request".
- Buttons: brand-filled primary; `.cursor-pointer` everywhere interactive.
- Empty states always guide the next action ("Browse catalog").
- Forms: visible labels (no placeholder-only), `role=alert` for errors, focus-visible rings.

## Accessibility
Skip-to-content link, aria labels on icon buttons, `aria-expanded` disclosures (mobile menu),
`aria-hidden` decorative icons, color contrast AA on tokens, RTL mirrored layout via logical properties (`ms-*`, `ps-*`, `text-start`).

## Known gaps
- zh-CN font not self-hosted (system stack).
- No formal motion system; transitions are minimal (prefers-reduced-motion not yet audited).
- Contrast of `--muted` on `--surface` in dark mode passes AA for normal text but should be re-checked after final brand sign-off.
