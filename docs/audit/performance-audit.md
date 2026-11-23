# Performance Audit — 2026-11-23
Honest headline: **no load testing, no profiling, no Core Web Vitals field data.** Only build-time and single-request measurements exist. Do not quote this as a scalability sign-off.

## Measured (production build, localhost, idle)
- TTFB `/en`: 0.037 s · total 0.038 s · body ~65 KB
- TTFB PDP: 0.023 s · total 0.027 s · body ~57 KB
- TTFB `/sitemap.xml`: 0.006 s
- Static assets: 833 KB total JS across 23 chunks; largest chunk 234 KB (React/Next runtime), next 170 KB (route-level). No analyzer run committed; route-level budgets not enforced.
- `npm run build`: compiles in seconds (Turbopack), 74/74 static pages generated; all app routes dynamic (ƒ) except not-found/robots/sitemap — expected for a fully SSR commerce app.

## Design choices affecting performance (deliberate)
- SSR everywhere for customer-visible pages (correct for per-user pricing/session); `force-dynamic` on admin to avoid caching per-user admin shells.
- Settings cached via `unstable_cache` with tag `settings`; mutations `revalidateTag("settings", "max")`.
- No `cacheComponents` / partial prefetching (ADR-004 in docs/architecture/decisions.md) — favors correctness over caching cleverness.
- `next/image` used for product images (lazy loading, sizing) — but no CDN, no remote patterns configured (local assets only).

## Risks & unknowns
- 🟠 **Database fan-out**: catalog/PDP queries untested for N+1 under concurrent load; PostgreSQL pool defaults un-tuned; no read replica.
- 🟠 **All-dynamic rendering**: every anonymous hit re-renders; fine at demo scale, will need route segment caching or ISR for catalog listings (safe because catalog is shared, non-personalized) before real traffic.
- 🟡 **No HTTP caching headers** tuned beyond framework defaults; no stale-while-revalidate for static catalog HTML.
- 🟡 **i18n dict** fully bundled per page (small — KB scale) ✅; no code-splitting issue observed.
- 🟡 Bundle: 234 KB largest chunk is acceptable but unmeasured against a budget; no CI size gate.
- ❌ No Lighthouse/WebPageTest run; no CWV (LCP/INP/CLS) lab data; no APM; no slow-query log review; no connection-pool saturation test; no failover.

## Quick wins not yet done
1. Route-segment `dynamic = "force-static"` (or ISR `revalidate`) for catalog/home/PDP shells with revalidation on product mutations.
2. `Cache-Control: public, max-age=…, stale-while-revalidate` for truly static assets; hashed chunks already immutable ✅ (Next default).
3. Bundle analyzer in CI + budget (e.g. route JS < 200 KB gz).
4. Cache catalog search results (short TTL) if listing pages go ISR.
5. Load test (k6/artillery) at 100 concurrent RFQ submissions + catalog browsing to find pool/serialization limits; decide Redis caching then, with measurements.
