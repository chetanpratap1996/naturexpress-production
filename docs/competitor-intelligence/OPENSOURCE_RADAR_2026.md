# NatureXpress EUDR — Master Open-Source Weapons Radar (2026)

> **Brutal Honesty Rule:** Every repository listed below is verified from live public search results. We distinguish clearly between:
> - **INSTALLED** (actual npm/Python package or cloned code in `g:\naturexpress-production`)
> - **LOGIC MIRRORED** (clean-room TypeScript implementation of the methodology, zero external dependency)
> - **NOT USED** (not installed, not imported)

---

## Part 1 — Honest Audit of the Original 6 GitHub Repos

| Repo | What It Is Used For | Installed / Used? | Exact Reality in Our Codebase | Why |
|---|---|---|---|---|
| **`forestdatapartnership/whisp`** & **`whisp-app`** | FAO Open Foris open-source EUDR plot risk API (Python + FastAPI + Celery + Redis + GEE). Runs `risk_pcrop` / `risk_acrop` / `risk_timber` convergence-of-evidence trees across multiple forest & commodity layers. | **NOT INSTALLED · LOGIC MIRRORED** | We wrote [lib/riskDecisionTree.ts](file:///g:/naturexpress-production/lib/riskDecisionTree.ts) + [WhispRiskDecisionPanel.tsx](file:///g:/naturexpress-production/src/components/WhispRiskDecisionPanel.tsx) mirroring its perennial-crop / pre-2020 agroforestry decision logic in pure TS. We do **not** run their Python/GEE service. | Your app is Next.js/Vercel TypeScript with live CDSE Sentinel-2/SAR. Deploying Celery/Redis/GEE just to start would add infra cost & latency. **When to use it:** add as an *optional* secondary-check badge once paying volume justifies a Python microservice. |
| **`georoots/fixer`, `editor`, `prepper`, `mapper`** | EFI-backed, client-side browser tools to convert CSV→GeoJSON, inspect forest overlays, edit shapes, and repair TRACES GeoJSON property/topology errors. | **NOT INSTALLED · NOT NEEDED** | We upgraded [lib/geojsonUtils.ts](file:///g:/naturexpress-production/lib/geojsonUtils.ts) and built our own free client-side [page.tsx](file:///g:/naturexpress-production/src/app/tools/geojson-fixer/page.tsx) (`/tools/geojson-fixer`). | GeoRoots is standalone apps meant for manual use; embedding them would duplicate what you already own and lose SEO/signup funnel traffic. **Use them only as QA test fixtures.** |
| **`GEOS-EUDR-RepoHub/gee_forest_agreement_layer`** (+ `Metadatabase-Geodata-EUDR`) | Thünen Institute GEE scripts merging multiple global forest maps (JRC, Hansen, etc.) to show agreement/disagreement + metadata catalog of open EUDR datasets. | **NOT USED** | Your [satelliteVerifyCore.ts](file:///g:/naturexpress-production/lib/satelliteVerifyCore.ts) currently relies on CDSE Sentinel-2 (NDVI/EVI) + Sentinel-1 SAR VH + PostGIS WDPA. | No GEE service account is wired into your Next.js prod runtime yet. **Best future use:** copy its multi-map consensus methodology if EU buyers ask for JRC GFC2020 V4 + Hansen + ESA WorldCover agreement scores. |
| **`mfrntic/eudr-api-client`** | Community Node.js client for EU TRACES NT SOAP API. | **NOT USED** | You already have your own [lib/tracesSoapClient.ts](file:///g:/naturexpress-production/lib/tracesSoapClient.ts) built directly from official EU Acceptance WSDLs/XSDs in `docs/traces-wsdl/v4/`. | Your client already supports V4 `submitDds`, `amendDds`, `withdrawDds`, `getDds`, `getDdsByInternalReference`, `EudrEchoService`, WS-Security whitespace stripping, and 25 MB validation. Using a smaller community wrapper would be a downgrade. |
| **`Eudr.Traces.ApiClient`** | Open-source .NET 10 library abstracting EU TRACES NT (`IEUDRServiceAgent`). | **NOT USED** | Different runtime (.NET vs Node.js/TypeScript). | Zero reason to run C#/.NET when your entire stack is TypeScript. Useful only as a cross-reference for EU API behavior changes. |
| **`HuaLeeeee/eudr-traceability-tool`** | Open-source Python CLI/script scanning supply-chain PDFs/images for GPS coords, legal permits, country risk, and HS codes. | **NOT USED** | We built a native TypeScript Gemini extractor at [route.ts](file:///g:/naturexpress-production/src/app/api/shipments/parse-invoice/route.ts) (`POST /api/shipments/parse-invoice`). | Keeps everything serverless on Vercel with zero Python runtime dependency and higher accuracy on messy Indian invoices/packing lists. |

---

## Part 2 — Deep Open-Source Weapons Radar (Every Layer of a World-Class EUDR Platform)

### A. Drop-In npm Packages Worth ACTUALLY Installing (High ROI, Low Maintenance)

| Package / Repo | Category | What It Unlocks for NatureXpress | Verdict |
|---|---|---|---|
| **`calvinmetcalf/shapefile-js` (`shpjs`)** | GIS Upload | Parse zipped **ESRI Shapefiles (`.zip` / `.shp` + `.dbf`)** directly in browser & Node! Huge win — Indian forest dept, surveyors, and large coffee estates often send `.shp` zips instead of GeoJSON. | **INSTALL NOW** |
| **`placemark/togeojson` (`@tmcw/togeojson`)** | GIS Upload | Bulletproof conversion of **KML, KMZ (unzipped), and GPX** tracks (Garmin / mobile walk-the-farm GPS loggers) into clean GeoJSON. More edge-case-safe than hand-rolled regex KML parsing! | **INSTALL NOW** |
| **`geoman-io/leaflet-geoman`** | Map Editing | Professional Leaflet plugin to **draw, edit, snap, split, cut holes, and drag polygons** directly inside `PolygonDrawer.tsx` & `FarmerMap.tsx` (you already use Leaflet!). | **INSTALL NOW** |
| **`dexie/Dexie.js`** | Offline Field Capture | Clean IndexedDB engine for `/field-capture` so field agents in Coorg/Wayanad/Chikmagalur with zero signal can map 200 plots + photos offline and reliably sync back without losing data. | **INSTALL NEXT** |
| **`w8r/polygon-clipping`** | Topology / Overlaps | Fast JS boolean polygon ops (`intersection`, `union`, `difference`). Lets you **mathematically detect overlapping neighboring plots** AND **split polygons with internal holes into TRACES-valid exterior rings** (instead of just dropping holes!). | **INSTALL NEXT** |
| **`Turfjs/turf` (`@turf/boolean-valid`, `@turf/kinks`, `@turf/unkink-polygon`)** | Geometry QA | Modular spatial checks: **`@turf/unkink-polygon` automatically splits bow-tie self-intersecting polygons** into valid MultiPolygons instead of forcing manual review! | **INSTALL NEXT** |

### B. Interoperability & Enterprise Standards (Beat osapiens / TraceX / TRST01!)

| Repo / Standard | What It Does | Strategic Value | Verdict |
|---|---|---|---|
| **`agstack/asset-registry`** (Linux Foundation) | Deterministic global geospatial farm-plot IDs (**GeoID**). | Instead of proprietary plot IDs, tag every NatureXpress canonical plot with an open **AgStack GeoID** so plots are deduplicated and interoperable across *all* EU buyers and registries. | **HIGH-VALUE ROADMAP** |
| **`gs1/EUDR-tool`** | Official GS1 Web Vocabulary JSON-LD generator for EUDR notifications. | Add a *"Download GS1 JSON-LD"* button alongside TRACES XML — huge credibility win with German/Dutch retail & food conglomerates. | **HIGH-VALUE ROADMAP** |
| **`openepcis/epcis-repository-ce`** & **`openepcis-dpp-ready`** | GS1 EPCIS 2.0 + CBV 2.0 supply-chain event tracking & Digital Product Passport (ESPR/EUDR/UNTP). | Reference schema for upgrading `lotGenealogy.ts` + `/passport/[token]` into future **EU Digital Product Passport (DPP)** compliant JSON-LD endpoints using **GS1 Digital Link (ISO/IEC 18975)**. | **STUDY SCHEMA (Don't run Java/Quarkus server)** |
| **UNTP (UN Transparency Protocol)** (`vocabulary.uncefact.org/untp/`) | W3C Verifiable Credentials for B2B origin passports & conformity credentials. | Lets your Buyer Passport prove *"Tamper-proof origin claim"* cryptographically without expensive blockchain hype (beats TraceX/TRST01 marketing with real W3C standards!). | **PHASE 2 PASSPORT** |

### C. Earth Observation, Radar & Agroforestry Intelligence

| Repo / Dataset | What It Does | Strategic Value | Verdict |
|---|---|---|---|
| **`projects/radar-wur/raddalert/v1`** (RADD) | Near-real-time **10m Sentinel-1 radar** tropical forest disturbance alerts (cloud-piercing!). | Huge complement to your `orbitalWatchtower.ts` for monsoon-season monitoring in Western Ghats / Kerala / Karnataka. | **INTEGRATE VIA GEE/API** |
| **`JRC/GFC2020_V4`** + **`projects/JRC/TMF/v1_2025`** | Official EU JRC Global Forest Cover 2020 v4 + Tropical Moist Forests annual transition maps. | Essential benchmark dataset when EU buyers ask *"What does JRC say for this plot?"* | **ADD TO SECONDARY CHECKER** |
| **`bnprasetio/eudr-check`** & **`myBytesResearch/eudr-risk-pipeline`** | Clean open-source GEE pipelines combining JRC GFC2020 + Hansen + TMF + radar layers. | Best blueprint if/when you add a lightweight Python/GEE second-opinion worker. | **STUDY / BLUEPRINT** |
| **`YvesMG1/MultimodalCD_deforestation`** (ETH Zürich) | Siamese U-Net / ChangeFormer fusing Sentinel-1 + Sentinel-2 for deforestation change detection. | Research benchmark for improving false-positive accuracy without paying Planet/Maxar. | **RESEARCH ONLY** |
| **`314H/saf-monitor`** | Monitors agroforestry systems using Sentinel-2 time series + tree-crown detection (DeepForest). | Directly relevant to Indian shade-grown coffee & spice estates! | **RESEARCH / PHASE 3** |
| **`climatechange-ai-tutorials/detect-deforestation`** | Sentinel-2 NDVI time-series + foundation model satellite embeddings tutorial. | Reference for upgrading seasonal anomaly detection inside `satelliteVerifyCore.ts`. | **RESEARCH ONLY** |
| **`protomaps/PMTiles`** & **`flatgeobuf`** | Single-file serverless vector/raster map tiles & ultra-fast binary vector streaming. | Lets `/farmers` render **50,000+ farm polygons smoothly** on mobile/desktop without crashing Leaflet or paying Mapbox bills! | **INSTALL WHEN >5K PLOTS** |

### D. Field Capture, PDF & Utility Ecosystem (Skip Rebuilding)

| Repo / Tool | What It Does | Verdict |
|---|---|---|
| **`getodk/collect` (ODK)** / **`opengisch/QField`** | Mature offline mobile GIS / form collection apps. | **Support importing their `.geojson`/`.kml`/`.shp` exports** — don't try to rebuild QGIS inside a browser! |
| **`mbloch/mapshaper`** | Gold-standard CLI/JS geometry simplification & Shapefile/GeoJSON/TopoJSON converter. | **Great offline batch tool** for onboarding giant 100k-plot cooperative datasets. |
| **`mapbox/geojson-rewind`** | Lightweight RFC 7946 ring winding-order enforcer. | Already handled by our `normalizePolygonRing()` in `geojsonUtils.ts`. |
| **`developmentseed/titiler`** & **`geotiffjs/geotiff.js`** | Cloud-optimized GeoTIFF (COG) rendering & dynamic tile servers. | Only needed later if you serve custom high-res raster overlays in the UI. |
| **`docling`** | Python PDF layout/table parser for complex documents. | Skip for now — Gemini multimodal PDF extraction in `/api/shipments/parse-invoice` already handles scanned Indian invoices cleanly. |

---

## Part 3 — Exact Execution Priority (If You Want Real 10× Leverage Next)

1. **Tier 1 (Do Next — 1 afternoon, massive real-world impact):**
   - `npm i shpjs @tmcw/togeojson @geoman-io/leaflet-geoman @turf/unkink-polygon polygon-clipping`
   - Instantly unlocks: **`.zip` Shapefile upload, GPX/KMZ upload, pro polygon editing/splitting, true overlap detection between neighbor plots, and automatic bow-tie polygon repair!**
2. **Tier 2 (Next sprint — locks in field agents & EU buyers):**
   - Install **`dexie`** for rock-solid offline queue in `/field-capture`.
   - Implement **AgStack GeoID** hashing on `canonicalPlotRegistry.ts` + **GS1 JSON-LD** export option (inspired by `gs1/EUDR-tool`).
3. **Tier 3 (Scale phase — only after real paying volume):**
   - Add an optional Python/GEE worker running **FAO Whisp + JRC GFC2020 V4 + RADD alerts** for disputed shade-coffee plots.
   - Adopt **`PMTiles`** if customers load 10,000+ polygons on one map.
