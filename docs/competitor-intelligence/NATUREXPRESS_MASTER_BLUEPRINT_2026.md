# NatureXpress EUDR — Complete 10-Section Master Blueprint (2026)

> **Purpose:** Single source of truth connecting every part of NatureXpress (`g:\naturexpress-production`), what is already built and verified, what still needs wiring, which open-source repo/tool improves each section, and the honest co-founder decision for each.

---

## Section 1 — Acquisition & Free PLG Wedge (`/`, `/tools/geojson-fixer`, `/pricing`, SEO)
- **Live Now:** Landing page, ROI comparison slider, pricing page (`₹7,417/mo` Pro Annual = ~€950/yr), blog, and **`/tools/geojson-fixer`** (100% client-side, zero-login; supports `.geojson`, `.kml`, `.gpx`, `.zip` Shapefile, auto-unkink, overlap detection, 6-decimal-first audit). Linked in `LandingNavbar.tsx`, `Footer.tsx`, and `sitemap.ts`.
- **Gap / Improvement:** Add a free **Indian Land Unit Calculator** tab/widget & publish **1 real cleared-container case study** once pilot customers ship.
- **Tool / Repo:** Already powered by `shpjs`, `@tmcw/togeojson`, `@turf/unkink-polygon`, `polygon-clipping`.
- **Decision:** **`DONE — ADD CASE STUDY NEXT`** (biggest conversion lever now is proof, not more code).

## Section 2 — Onboarding & Data Ingestion (`/shipments/new`, `/shipments/import`, `/kisan/[token]`)
- **Live Now:**
  - **AI Invoice / Packing List Dropzone** (`POST /api/shipments/parse-invoice`, Gemini 1.5 Flash, rate-limited & authenticated).
  - Excel/CSV bulk importer + WhatsApp Kisan links + India Board importers (`indiaBoardImporters.ts`).
  - **`lib/indiaLandUnits.ts`** (`"2 Acres 20 Guntas"`, `"150 cents"`, `"12 acres"`, `"4 bigha"` → exact EUDR ha).
  - **`lib/farmerDedup.ts`** (`fuse.js` fuzzy name + 250m GPS duplicate catcher).
- **Gap / Improvement:** Wire `parseIndianLandAreaToHectares()` and `detectFuzzyDuplicateFarmers()` directly into `/shipments/import` preview step so brokers see unit conversions & duplicate warnings *before* hitting Save.
- **Tool / Repo:** `fuse.js` (installed), `shpjs` (installed), `@tmcw/togeojson` (installed).
- **Decision:** **`WIRE NEXT`** (high daily UX payoff for Indian coffee/spice exporters).

## Section 3 — Geolocation & Plot Registry (`/farmers`, `/farmers/[id]`, `canonicalPlotRegistry.ts`)
- **Live Now:**
  - Upgraded `lib/geojsonUtils.ts` (6-decimal-first rounding, `ProducerName`, `Area` enforcement, `MultiPolygon` preservation, 25 MB + 950k vertex checks).
  - `lib/spatialPowerTools.ts` (`shpjs`, `togeojson`, `@turf/unkink-polygon`, `polygon-clipping`).
  - `lib/agstackGeoId.ts` (deterministic ring-rotation-invariant `nxgeo_` GeoID).
- **Gap / Improvement:** Store `geo_id` column in Supabase when adding next migration; optionally add `@geoman-io/leaflet-geoman` once Leaflet/React 19 peer deps align.
- **Tool / Repo:** `agstack/asset-registry` concept (mirrored), `protomaps/PMTiles` (defer until >5,000 plots/map).
- **Decision:** **`SHIPPED — DEFER PMTiles`** (no customer needs 50k tiles on Day 1).

## Section 4 — Offline Field Capture (`/field-capture`, `lib/offlineFieldStore.ts`)
- **Live Now:** `/field-capture` route + **`lib/offlineFieldStore.ts`** (`dexie` IndexedDB queue with `pending` / `synced` / `failed` states).
- **Gap / Improvement:** Wire the `/field-capture` UI save button to fall back to `queueOfflinePlot()` when `!navigator.onLine`, plus show a *"3 plots waiting to sync"* badge when signal returns.
- **Tool / Repo:** `dexie` (installed). Keep supporting KML/GPX/Shapefile exports from `getodk/collect` and `opengisch/QField` instead of rebuilding QGIS.
- **Decision:** **`WIRE NEXT`**.

## Section 5 — Satellite & Earth Observation Engine (`satelliteVerifyCore.ts`, `eoConsensusEngine.ts`)
- **Live Now:**
  - CDSE **Sentinel-2 optical (NDVI/EVI)** + **Sentinel-1 SAR VH cloud-piercing** + seasonal 2020 baseline + shade-coffee mitigation + PostGIS WDPA protected-area overlap.
  - **`lib/eoConsensusEngine.ts`** (weighted multi-layer consensus + optional `EO_WHISP_WORKER_URL` hook for remote Python/GEE Whisp + JRC GFC2020 V4 + RADD 10m alerts).
- **Gap / Improvement:** Optional pay-per-plot **3m commercial imagery (Planet/Maxar)** fallback for rare customs disputes; deploy external Python/GEE Whisp worker only once volume justifies hosting.
- **Tool / Repo:** `forestdatapartnership/whisp`, `JRC/GFC2020_V4`, `projects/radar-wur/raddalert/v1` (all pluggable via `eoConsensusEngine.ts`).
- **Decision:** **`SHIPPED — DEFER GEE WORKER`**.

## Section 6 — Risk Assessment, Legality & Anti-Laundering (`riskDecisionTree.ts`, `yieldPlausibility.ts`)
- **Live Now:**
  - **`YieldPlausibilityCard.tsx`** live inside `/shipments/[id]` (catches `claimed_kg / total_area_ha` laundering).
  - **`WhispRiskDecisionPanel.tsx`** live inside `/farmers/[id]` (`1 · Record → 2 · Flag → 3 · Mitigate → 4 · Re-verify → 5 · Conclude`) + signed **Shade-Coffee Expert Override** saved to `shipment_farmers.notes`.
- **Gap / Improvement:** Include the signed Shade-Coffee Override notes & Yield Plausibility summary inside `auditDossierGenerator.ts` (PDF export) so EU auditors see them in the printable dossier.
- **Tool / Repo:** Pure TypeScript, zero extra dependencies.
- **Decision:** **`LIVE — ADD TO PDF EXPORT NEXT`**.

## Section 7 — EU TRACES NT Filing Engine (`tracesSoapClient.ts`, `tracesXMLGenerator.ts`)
- **Live Now:** Official EU V4 WSDL/XSD schemas (`docs/traces-wsdl/v4/`), `submitDds`, `amendDds`, `withdrawDds`, `getDds`, `getDdsByInternalReference`, `EudrEchoService`. All 6 production landmines fixed (`stripBase64Whitespace`, 25 MB byte cap, 950k vertex chunker, XML entity decoding).
- **Gap / Improvement:** Wrap outbound `fetch()` calls to TRACES NT & CDSE in **`withExponentialRetry()`** (`lib/resilientRetry.ts`) for automatic 429/502/503/504 recovery.
- **Tool / Repo:** `lib/resilientRetry.ts` (built, zero deps). Skip `mfrntic/eudr-api-client` & `Eudr.Traces.ApiClient`.
- **Decision:** **`HARDENED — WIRE RETRY WRAPPER`**.

## Section 8 — Buyer Passport, QR Codes & ERP Interoperability (`/passport/[token]`, `gs1JsonLd.ts`, `buyerWebhook.ts`)
- **Live Now:**
  - Public `/passport/[token]` route.
  - **`lib/passportQr.ts`** (`qrcode` SVG/PNG offline generator).
  - **`lib/gs1JsonLd.ts`** (GS1 Digital Link + Web Vocabulary JSON-LD exporter).
  - **`lib/buyerWebhook.ts`** (HMAC-SHA256 signed ERP webhook payload & timing-safe verifier).
- **Gap / Improvement:** Render live **scannable QR code** on `/passport/[token]` (**executing right now!**) + add *"Download GS1 JSON-LD"* button.
- **Tool / Repo:** `qrcode` (installed), `gs1/EUDR-tool` & UNTP concepts (mirrored).
- **Decision:** **`WIRE QR RIGHT NOW`**.

## Section 9 — Governance, Security & 5-Year Archive (`auditLocker.ts`, `apiAuth.ts`, RLS)
- **Live Now:** Bearer JWT `requireAuth`, `isValidCronRequest` (timing-safe), `checkRateLimit`, Supabase RLS migrations, `auditLocker.ts`, `auditDossierGenerator.ts`.
- **Gap / Improvement:** Distributed rate-limiting (Upstash Redis or Vercel WAF) before large enterprise traffic spikes; explicit EU data-residency statement on security/trust page.
- **Decision:** **`SOLID FOR LAUNCH`**.

## Section 10 — Commercial GTM & Trust Proof (The Actual 10× Multiplier)
- **Live Now:** Unbeatable India SME pricing (`₹24,999/qtr` Growth, `₹89,000/yr` Pro Annual ≈ **€950/yr** vs LiveEO **€3,990/yr capped at 5 suppliers**), Razorpay INR billing, free `/tools/geojson-fixer`.
- **Highest-Leverage Non-Code Move:** Onboard **5–10 real Indian coffee/spice/rubber exporters**, help them prepare and clear real EU containers, and publish concrete receipts (*time saved, consultant fees avoided, zero TRACES rejections*).
- **Decision:** **`#1 FOUNDER PRIORITY`**.

---

*Master Blueprint last updated: 2026-12-29 · Verified at 82/82 passing tests & `TSC=0`.*
