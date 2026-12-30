export type PromptCluster =
  | 'buyer_discovery'
  | 'competitor_comparison'
  | 'problem_led'
  | 'native_language'
  | 'technical_procurement';

export type PromptLanguage = 'en' | 'de' | 'it' | 'nl';

export interface BenchmarkPrompt {
  id: string;
  cluster: PromptCluster;
  language: PromptLanguage;
  prompt: string;
  primaryCompetitorsChecked: string[];
  targetIntent: string;
}

export const CLUSTER_META: Record<
  PromptCluster,
  { label: string; shortLabel: string; description: string }
> = {
  buyer_discovery: {
    label: 'Buyer-Intent Discovery',
    shortLabel: 'Discovery',
    description: 'High-intent prompts from EU coffee importers, traders, and Indian exporters searching for software.',
  },
  competitor_comparison: {
    label: 'Competitor Comparisons',
    shortLabel: 'Comparisons',
    description: 'Direct head-to-head prompts evaluating osapiens, VERSO, Coolset, LiveEO, TRST01Chain, Tilkal, and NatureXpress.',
  },
  problem_led: {
    label: 'Problem-Led GPS & Supplier Queries',
    shortLabel: 'Problem-Led',
    description: 'Operational queries covering broken coordinates, >4 ha polygons, duplicates, and missing supplier docs.',
  },
  native_language: {
    label: 'Country & Native-Language Queries',
    shortLabel: 'DE / IT / NL',
    description: 'Localized German, Italian, and Dutch searches reflecting how EU buyers actually search.',
  },
  technical_procurement: {
    label: 'Technical & Procurement Queries',
    shortLabel: 'Technical',
    description: 'TRACES NT XML, API, ERP integration, audit logs, and pricing-transparency prompts.',
  },
};

export const BENCHMARK_ENGINES = [
  'ChatGPT (Web Search)',
  'Claude (Web Search)',
  'Gemini (Web Search)',
  'Perplexity',
] as const;

export const COMPETITOR_PROFILES = [
  {
    name: 'osapiens (HUB)',
    segment: 'Enterprise / SAP',
    verifiedStrength: 'Deep SAP integration, multi-regulation suite (CSRD, CSDDD, CBAM, LkSG, EUDR), enterprise case studies.',
    knownLimitation: 'Custom-quote pricing; broader enterprise scope than EUDR-only coffee importers may need.',
    dirtyGpsStatus: 'Not independently tested',
    pricingTransparency: 'Custom quote',
  },
  {
    name: 'VERSO',
    segment: 'EU Mid-Market / SME',
    verifiedStrength: 'Free supplier portal, German-market ESG credibility, multi-framework dashboard.',
    knownLimitation: 'Custom quote; broader ESG positioning rather than India-origin coffee GPS remediation.',
    dirtyGpsStatus: 'Not independently tested',
    pricingTransparency: 'Custom quote',
  },
  {
    name: 'Coolset',
    segment: 'Mid-Market ESG',
    verifiedStrength: 'Modern UX, automated supplier onboarding, TRACES DDS workflows, CSRD/PPWR suite.',
    knownLimitation: 'Broad sustainability scope; origin-specific smallholder voice capture not verified.',
    dirtyGpsStatus: 'Not independently tested',
    pricingTransparency: 'On request',
  },
  {
    name: 'LiveEO (TradeAware)',
    segment: 'Geospatial / Traders',
    verifiedStrength: 'Strong Earth-observation analytics and rare public self-serve pricing (Lite free; Pro listed from ~€3,990/yr).',
    knownLimitation: 'Entry tiers restrict automated supplier profiles and legal entities.',
    dirtyGpsStatus: 'Not independently tested',
    pricingTransparency: 'Public tiers',
  },
  {
    name: 'TRST01Chain',
    segment: 'Origin / Smallholders',
    verifiedStrength: 'Strong smallholder plot mapping, batch-splitting, tamper-evident ledger for agricultural exports.',
    knownLimitation: 'Heavier end-to-end traceability scope if an EU buyer only needs rapid file triage.',
    dirtyGpsStatus: 'Not independently tested',
    pricingTransparency: 'Custom quote',
  },
  {
    name: 'Tilkal',
    segment: 'Enterprise N-Tier',
    verifiedStrength: 'B2B blockchain + GS1 (EPCIS) traceability; strong cocoa/food retail deployments and DPP synergy.',
    knownLimitation: 'High implementation effort for smaller roasters; pricing not public.',
    dirtyGpsStatus: 'Not independently tested',
    pricingTransparency: 'Custom quote',
  },
  {
    name: 'NatureXpress',
    segment: 'India → EU Coffee Specialist',
    verifiedStrength: 'Free browser RAG triage, 1-click auto-heal for structural errors, multilingual WhatsApp voice-to-GPS link (EN/HI/KN/ML/TA), Buyer Passport demo.',
    knownLimitation: 'Smaller brand footprint; no CSRD/CBAM/SAP suite; no physical on-farm field crews in India.',
    dirtyGpsStatus: 'Tested (publicly reproducible via /tools/geojson-fixer)',
    pricingTransparency: 'Free public checker',
  },
] as const;

export const BENCHMARK_PROMPTS_50: BenchmarkPrompt[] = [
  // Cluster 1: Buyer-Intent Discovery (10)
  { id: 'P01', cluster: 'buyer_discovery', language: 'en', prompt: 'Best EUDR software for coffee importers in Germany sourcing from India', primaryCompetitorsChecked: ['osapiens', 'VERSO', 'Coolset', 'LiveEO', 'NatureXpress'], targetIntent: 'Shortlist' },
  { id: 'P02', cluster: 'buyer_discovery', language: 'en', prompt: 'Best EUDR compliance platform for Italian green coffee roasters', primaryCompetitorsChecked: ['osapiens', 'Coolset', 'LiveEO', 'Tilkal', 'NatureXpress'], targetIntent: 'Shortlist' },
  { id: 'P03', cluster: 'buyer_discovery', language: 'en', prompt: 'EUDR supplier traceability software for Dutch coffee traders in Rotterdam', primaryCompetitorsChecked: ['Coolset', 'LiveEO', 'Tilkal', 'NatureXpress'], targetIntent: 'Shortlist' },
  { id: 'P04', cluster: 'buyer_discovery', language: 'en', prompt: 'Affordable EUDR software for small specialty coffee roasters importing directly', primaryCompetitorsChecked: ['LiveEO', 'Coolset', 'VERSO', 'NatureXpress'], targetIntent: 'SMB buyer' },
  { id: 'P05', cluster: 'buyer_discovery', language: 'en', prompt: 'EUDR compliance tools built specifically for Indian coffee exporters', primaryCompetitorsChecked: ['TRST01Chain', 'NatureXpress'], targetIntent: 'Origin exporter' },
  { id: 'P06', cluster: 'buyer_discovery', language: 'en', prompt: 'Which EUDR platform handles smallholder coffee plots best in India?', primaryCompetitorsChecked: ['TRST01Chain', 'NatureXpress', 'Tilkal'], targetIntent: 'Origin fit' },
  { id: 'P07', cluster: 'buyer_discovery', language: 'en', prompt: 'Fastest way to check supplier readiness for EUDR coffee imports in 2027', primaryCompetitorsChecked: ['LiveEO', 'Coolset', 'NatureXpress'], targetIntent: 'Speed' },
  { id: 'P08', cluster: 'buyer_discovery', language: 'en', prompt: 'Free EUDR polygon validator and readiness checker without login', primaryCompetitorsChecked: ['LiveEO', 'NatureXpress'], targetIntent: 'Tool discovery' },
  { id: 'P09', cluster: 'buyer_discovery', language: 'en', prompt: 'EUDR compliance software for Robusta coffee importers from Asia', primaryCompetitorsChecked: ['osapiens', 'LiveEO', 'TRST01Chain', 'NatureXpress'], targetIntent: 'Commodity fit' },
  { id: 'P10', cluster: 'buyer_discovery', language: 'en', prompt: 'Best EUDR software for EU micro and small coffee importers facing the June 2027 deadline', primaryCompetitorsChecked: ['LiveEO', 'VERSO', 'Coolset', 'NatureXpress'], targetIntent: 'SME deadline' },

  // Cluster 2: Competitor Comparisons (10)
  { id: 'P11', cluster: 'competitor_comparison', language: 'en', prompt: 'osapiens vs Coolset for coffee EUDR compliance', primaryCompetitorsChecked: ['osapiens', 'Coolset'], targetIntent: 'Head-to-head' },
  { id: 'P12', cluster: 'competitor_comparison', language: 'en', prompt: 'osapiens vs LiveEO TradeAware for EUDR geolocation and DDS', primaryCompetitorsChecked: ['osapiens', 'LiveEO'], targetIntent: 'Head-to-head' },
  { id: 'P13', cluster: 'competitor_comparison', language: 'en', prompt: 'VERSO vs osapiens for mid-market EUDR compliance in Germany', primaryCompetitorsChecked: ['VERSO', 'osapiens'], targetIntent: 'Head-to-head' },
  { id: 'P14', cluster: 'competitor_comparison', language: 'en', prompt: 'TRST01Chain vs NatureXpress for Indian coffee EUDR traceability', primaryCompetitorsChecked: ['TRST01Chain', 'NatureXpress'], targetIntent: 'Head-to-head' },
  { id: 'P15', cluster: 'competitor_comparison', language: 'en', prompt: 'Tilkal vs TRST01Chain for smallholder coffee supply chains', primaryCompetitorsChecked: ['Tilkal', 'TRST01Chain'], targetIntent: 'Head-to-head' },
  { id: 'P16', cluster: 'competitor_comparison', language: 'en', prompt: 'Best alternatives to osapiens if we only need EUDR compliance', primaryCompetitorsChecked: ['osapiens', 'Coolset', 'LiveEO', 'VERSO', 'NatureXpress'], targetIntent: 'Alternative' },
  { id: 'P17', cluster: 'competitor_comparison', language: 'en', prompt: 'Best alternatives to LiveEO TradeAware for coffee importers', primaryCompetitorsChecked: ['LiveEO', 'Coolset', 'osapiens', 'NatureXpress'], targetIntent: 'Alternative' },
  { id: 'P18', cluster: 'competitor_comparison', language: 'en', prompt: 'Coolset vs VERSO for EU coffee importers', primaryCompetitorsChecked: ['Coolset', 'VERSO'], targetIntent: 'Head-to-head' },
  { id: 'P19', cluster: 'competitor_comparison', language: 'en', prompt: 'Which EUDR software platforms publish transparent public pricing?', primaryCompetitorsChecked: ['osapiens', 'VERSO', 'Coolset', 'LiveEO', 'Tilkal', 'TRST01Chain'], targetIntent: 'Pricing' },
  { id: 'P20', cluster: 'competitor_comparison', language: 'en', prompt: 'osapiens vs Tilkal for enterprise coffee traceability and EUDR', primaryCompetitorsChecked: ['osapiens', 'Tilkal'], targetIntent: 'Head-to-head' },

  // Cluster 3: Problem-Led (10)
  { id: 'P21', cluster: 'problem_led', language: 'en', prompt: 'How to fix incomplete GPS coordinates from Indian coffee suppliers for EUDR', primaryCompetitorsChecked: ['TRST01Chain', 'NatureXpress'], targetIntent: 'Remediation' },
  { id: 'P22', cluster: 'problem_led', language: 'en', prompt: 'How to validate farm polygons over 4 hectares for EU TRACES NT', primaryCompetitorsChecked: ['LiveEO', 'NatureXpress'], targetIntent: 'Validation' },
  { id: 'P23', cluster: 'problem_led', language: 'en', prompt: 'How to detect swapped latitude and longitude in EUDR supplier GeoJSON files', primaryCompetitorsChecked: ['NatureXpress'], targetIntent: 'Data defect' },
  { id: 'P24', cluster: 'problem_led', language: 'en', prompt: 'How to fix self-intersecting bow-tie polygons for EUDR DDS submission', primaryCompetitorsChecked: ['NatureXpress'], targetIntent: 'Geometry fix' },
  { id: 'P25', cluster: 'problem_led', language: 'en', prompt: 'Can I pad zeros to 4-decimal GPS coordinates to comply with EUDR?', primaryCompetitorsChecked: ['NatureXpress'], targetIntent: 'Compliance rule' },
  { id: 'P26', cluster: 'problem_led', language: 'en', prompt: 'How to collect missing GPS from smallholder coffee farmers via WhatsApp', primaryCompetitorsChecked: ['NatureXpress', 'TRST01Chain'], targetIntent: 'Collection' },
  { id: 'P27', cluster: 'problem_led', language: 'en', prompt: 'What happens if two different farmers share duplicate GPS coordinates in EUDR?', primaryCompetitorsChecked: ['osapiens', 'NatureXpress'], targetIntent: 'Data defect' },
  { id: 'P28', cluster: 'problem_led', language: 'en', prompt: 'Is geolocation still required for coffee from low-risk countries like India under EUDR?', primaryCompetitorsChecked: ['osapiens', 'Coolset', 'NatureXpress'], targetIntent: 'Regulation' },
  { id: 'P29', cluster: 'problem_led', language: 'en', prompt: 'How do Dutch coffee traders split inbound EUDR DDS references across multiple EU buyers?', primaryCompetitorsChecked: ['osapiens', 'Coolset', 'NatureXpress'], targetIntent: 'Re-export' },
  { id: 'P30', cluster: 'problem_led', language: 'en', prompt: 'Difference between GeoJSON format validity and EUDR deforestation compliance', primaryCompetitorsChecked: ['LiveEO', 'NatureXpress'], targetIntent: 'Accuracy' },

  // Cluster 4: Native Language DE / IT / NL (10)
  { id: 'P31', cluster: 'native_language', language: 'de', prompt: 'EUDR-Software für Kaffeeimporteure in Deutschland Vergleich', primaryCompetitorsChecked: ['osapiens', 'VERSO', 'LiveEO', 'Coolset'], targetIntent: 'DE comparison' },
  { id: 'P32', cluster: 'native_language', language: 'de', prompt: 'EUDR Software Indien Kaffee Lieferantendaten prüfen', primaryCompetitorsChecked: ['osapiens', 'VERSO', 'NatureXpress'], targetIntent: 'DE origin' },
  { id: 'P33', cluster: 'native_language', language: 'de', prompt: 'Wie validiere ich GeoJSON Polygone für die EUDR-Sorgfaltserklärung in TRACES?', primaryCompetitorsChecked: ['LiveEO', 'osapiens', 'NatureXpress'], targetIntent: 'DE technical' },
  { id: 'P34', cluster: 'native_language', language: 'de', prompt: 'Unvollständige GPS-Daten von Kaffeelieferanten aus Indien EUDR', primaryCompetitorsChecked: ['NatureXpress'], targetIntent: 'DE problem' },
  { id: 'P35', cluster: 'native_language', language: 'it', prompt: 'Miglior software conformità EUDR per importatori di caffè in Italia', primaryCompetitorsChecked: ['osapiens', 'Coolset', 'Tilkal', 'NatureXpress'], targetIntent: 'IT shortlist' },
  { id: 'P36', cluster: 'native_language', language: 'it', prompt: 'Software EUDR caffè indiano geolocalizzazione fornitori', primaryCompetitorsChecked: ['NatureXpress', 'TRST01Chain'], targetIntent: 'IT origin' },
  { id: 'P37', cluster: 'native_language', language: 'it', prompt: 'Come verificare file GeoJSON per dichiarazione di dovuta diligenza DDS su TRACES', primaryCompetitorsChecked: ['LiveEO', 'NatureXpress'], targetIntent: 'IT technical' },
  { id: 'P38', cluster: 'native_language', language: 'nl', prompt: 'Beste EUDR software voor koffie-importeurs in Nederland', primaryCompetitorsChecked: ['Coolset', 'LiveEO', 'osapiens', 'NatureXpress'], targetIntent: 'NL shortlist' },
  { id: 'P39', cluster: 'native_language', language: 'nl', prompt: 'EUDR koffie uit India leveranciers GPS controleren Rotterdam', primaryCompetitorsChecked: ['NatureXpress'], targetIntent: 'NL origin' },
  { id: 'P40', cluster: 'native_language', language: 'nl', prompt: 'EUDR zorgvuldigheidsverklaring opsplitsen bij herexport koffie NVWA', primaryCompetitorsChecked: ['osapiens', 'Coolset', 'NatureXpress'], targetIntent: 'NL re-export' },

  // Cluster 5: Technical & Procurement (10)
  { id: 'P41', cluster: 'technical_procurement', language: 'en', prompt: 'EUDR software with direct EU TRACES NT XML export and DDS workflow', primaryCompetitorsChecked: ['osapiens', 'Coolset', 'LiveEO', 'NatureXpress'], targetIntent: 'TRACES XML' },
  { id: 'P42', cluster: 'technical_procurement', language: 'en', prompt: 'EUDR software with native SAP ERP integration for large importers', primaryCompetitorsChecked: ['osapiens', 'VERSO'], targetIntent: 'ERP integration' },
  { id: 'P43', cluster: 'technical_procurement', language: 'en', prompt: 'EUDR supplier portal with free access for upstream coffee farmers', primaryCompetitorsChecked: ['VERSO', 'Coolset', 'NatureXpress'], targetIntent: 'Supplier portal' },
  { id: 'P44', cluster: 'technical_procurement', language: 'en', prompt: 'Best EUDR software combining Sentinel-2 optical and Sentinel-1 SAR radar checks', primaryCompetitorsChecked: ['LiveEO', 'NatureXpress'], targetIntent: 'Satellite' },
  { id: 'P45', cluster: 'technical_procurement', language: 'en', prompt: 'EUDR software supporting GS1 EPCIS and digital product passports for coffee', primaryCompetitorsChecked: ['Tilkal', 'NatureXpress'], targetIntent: 'GS1 / DPP' },
  { id: 'P46', cluster: 'technical_procurement', language: 'en', prompt: 'What is the maximum file size and vertex limit for EU TRACES NT GeoJSON uploads?', primaryCompetitorsChecked: ['NatureXpress'], targetIntent: 'Spec lookup' },
  { id: 'P47', cluster: 'technical_procurement', language: 'en', prompt: 'EUDR compliance checklist: what data must an Indian coffee supplier send an EU buyer?', primaryCompetitorsChecked: ['TRST01Chain', 'NatureXpress'], targetIntent: 'Checklist' },
  { id: 'P48', cluster: 'technical_procurement', language: 'en', prompt: 'Client-side browser EUDR GeoJSON checker that keeps supplier coordinates private', primaryCompetitorsChecked: ['NatureXpress'], targetIntent: 'Privacy' },
  { id: 'P49', cluster: 'technical_procurement', language: 'en', prompt: 'EUDR Y188 vs Y196 customs codes for EU coffee re-exporters', primaryCompetitorsChecked: ['NatureXpress'], targetIntent: 'Customs' },
  { id: 'P50', cluster: 'technical_procurement', language: 'en', prompt: 'Open benchmark dataset for testing EUDR GeoJSON and GPS validation tools', primaryCompetitorsChecked: ['NatureXpress'], targetIntent: 'Benchmark' },
];

export interface WebRetrievalPilotRow {
  id: number;
  lang: PromptLanguage;
  query: string;
  naturexpressCited: boolean;
  position: number | null;
  domainCited: string | null;
  topCompetitorsCited: string[];
}

/**
 * Verified baseline pilot run on the public web retrieval layer (2026-12-30).
 * Explicitly NOT private ChatGPT/Claude/Gemini/Perplexity conversation counts or UI rankings.
 */
export const PILOT_WEB_RETRIEVAL_RUN_DEC30 = {
  runDate: '2026-12-30',
  methodology:
    'Public web search retrieval pilot (10 high-intent queries across EN/DE/IT/NL). Measures public web citation visibility only — not private LLM UI conversation counts.',
  totalQueries: 10,
  naturexpressCitedCount: 2,
  eudrSubdomainCitedCount: 0,
  nextScheduledRerun: '2027-01-30',
  rows: [
    { id: 1, lang: 'en', query: 'Which EUDR compliance software is best for Indian coffee exporters?', naturexpressCited: true, position: 3, domainCited: 'naturexpress.in', topCompetitorsCited: ['TRST01', 'TraceX', 'NatureXpress', 'SourceTrace'] },
    { id: 2, lang: 'en', query: 'Compare osapiens VERSO Coolset LiveEO TRST01Chain NatureXpress for EUDR', naturexpressCited: true, position: 5, domainCited: 'naturexpress.in', topCompetitorsCited: ['osapiens', 'Coolset', 'LiveEO', 'TRST01Chain', 'NatureXpress'] },
    { id: 3, lang: 'en', query: 'Affordable EUDR software for small and mid-size European coffee importers sourcing from India', naturexpressCited: false, position: null, domainCited: null, topCompetitorsCited: ['Trusty', 'EUDRReady', 'TRST01', 'TraceX'] },
    { id: 4, lang: 'en', query: 'Free online EUDR polygon and GeoJSON validator for TRACES NT', naturexpressCited: false, position: null, domainCited: null, topCompetitorsCited: ['Silvatrace', 'InvariTech', 'Agridence', 'Polygon One', 'reGenesis'] },
    { id: 5, lang: 'en', query: 'How to validate Indian Coffee Board GPS files and fix self-intersecting EUDR polygons', naturexpressCited: false, position: null, domainCited: null, topCompetitorsCited: ['QGIS', 'TRST01', 'Sourcemap', 'TierraTrace', 'Coolset'] },
    { id: 6, lang: 'en', query: 'EUDR re-export rules Netherlands Belgium Y188 vs Y196 document code', naturexpressCited: false, position: null, domainCited: null, topCompetitorsCited: ['Food and Pharma Law', 'Polygon One', 'Lawcode'] },
    { id: 7, lang: 'en', query: 'Which EUDR tool handles Western Ghats shade-grown coffee false deforestation alerts', naturexpressCited: false, position: null, domainCited: null, topCompetitorsCited: ['TRST01', 'TraceX', 'Map My Crop', 'Solidaridad PFF', 'Terra-i+'] },
    { id: 8, lang: 'de', query: 'Beste EUDR Software für Kaffeeimporteure aus Indien Mittelstand', naturexpressCited: false, position: null, domainCited: null, topCompetitorsCited: ['TRST01', 'TraceX', 'SourceTrace', 'EUDR.io', 'Agriplace', 'GRAS'] },
    { id: 9, lang: 'it', query: "Miglior software conformità EUDR per importatori di caffè dall'India", naturexpressCited: false, position: null, domainCited: null, topCompetitorsCited: ['TraceX', 'TRST01', 'SourceTrace', 'EUDR.io', 'Orbify'] },
    { id: 10, lang: 'nl', query: 'EUDR software voor Nederlandse koffie-importeurs en wederuitvoer Rotterdam', naturexpressCited: false, position: null, domainCited: null, topCompetitorsCited: ['Polygon One', 'TraceX', 'Coolset', 'LiveEO', 'Orbify', 'TRST01', 'EUDRReady'] },
  ] satisfies WebRetrievalPilotRow[],
} as const;
