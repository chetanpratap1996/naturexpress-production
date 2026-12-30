// lib/passportAttribution.ts — Single Source of Truth for EUDR Passport Attribution & Viral Loop
// Shared across Web Passport (/passport/[token]), Audit Dossier PDF, and GS1 JSON-LD exports.

export type PassportAttributionMedium = 'web' | 'pdf' | 'jsonld';

export interface PassportAttributionInput {
  isDemoPreview?: boolean;
  isWhiteLabel?: boolean;
  hsCode?: string | null;
  medium: PassportAttributionMedium;
}

export interface PassportAttribution {
  showFooter: boolean;
  showCta: boolean;
  primaryText: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  pdfShortText: string;
  pdfCtaLabel: string | null;
  legalNote: string;
  providerName: string;
  providerUrl: string;
}

const PROVIDER_NAME = 'NatureXpress EUDR';
const PROVIDER_BASE_URL = 'https://eudr.naturexpress.in';
const DEFAULT_LEGAL_NOTE =
  'Protected area screening data: UNEP-WCMC and IUCN (WDPA), Dec 2026 — protectedplanet.net. Screening output supports due diligence; EU operators retain Article 4 filing responsibility.';

/**
 * Keep only digits from HS/CN code so zero PII, tokens, or company names
 * ever leak into outbound attribution URLs.
 */
function sanitizeHsCode(hsCode?: string | null): string | null {
  if (!hsCode) return null;
  const digits = String(hsCode).replace(/[^0-9]/g, '').slice(0, 8);
  return digits.length >= 2 ? digits : null;
}

/**
 * Build a privacy-safe outbound attribution URL with zero tokens or customer identifiers.
 */
export function buildPassportAttributionUrl(
  medium: PassportAttributionMedium,
  hsCode?: string | null,
): string {
  const params = new URLSearchParams({
    utm_source: `passport_${medium}`,
    utm_medium: 'eu_handoff',
    utm_campaign: 'buyer_loop',
  });
  const safeHs = sanitizeHsCode(hsCode);
  if (safeHs) {
    params.set('hs', safeHs);
  }
  return `${PROVIDER_BASE_URL}/?${params.toString()}`;
}

/**
 * Single source of truth for Passport web footer, PDF footer, and GS1 JSON-LD metadata.
 *
 * Rules:
 * - White-label (`isWhiteLabel: true`): readable, neutral engine credit only — ZERO CTA, ZERO link, ZERO "free" promo.
 * - Demo preview (`isDemoPreview: true`): honest sample-preview labeling + clickable CTA.
 * - Standard / shared passport: audit-grade baseline credit + quiet clickable CTA.
 */
export function buildPassportAttribution(
  input: PassportAttributionInput,
): PassportAttribution {
  const isWhiteLabel = Boolean(input.isWhiteLabel);
  const isDemoPreview = Boolean(input.isDemoPreview);
  const ctaUrl = isWhiteLabel ? null : buildPassportAttributionUrl(input.medium, input.hsCode);

  if (isWhiteLabel) {
    return {
      showFooter: true,
      showCta: false,
      primaryText: 'Verification engine: NatureXpress · Dec 31, 2020 screening baseline',
      ctaLabel: null,
      ctaUrl: null,
      pdfShortText: 'Verification engine: NatureXpress · Dec 31, 2020 baseline',
      pdfCtaLabel: null,
      legalNote: DEFAULT_LEGAL_NOTE,
      providerName: PROVIDER_NAME,
      providerUrl: PROVIDER_BASE_URL,
    };
  }

  if (isDemoPreview) {
    return {
      showFooter: true,
      showCta: true,
      primaryText: 'Sample preview layout · Live Dec 31, 2020 Sentinel-2 + SAR screening runs on your own plots',
      ctaLabel: 'Run a 5-plot supplier check →',
      ctaUrl,
      pdfShortText: 'Sample preview · Dec 31, 2020 baseline · NatureXpress EUDR',
      pdfCtaLabel: 'Run a 5-plot check ->',
      legalNote: DEFAULT_LEGAL_NOTE,
      providerName: PROVIDER_NAME,
      providerUrl: PROVIDER_BASE_URL,
    };
  }

  return {
    showFooter: true,
    showCta: true,
    primaryText: 'Screening baseline: Dec 31, 2020 (Sentinel-2 + Sentinel-1 SAR) · Prepared with NatureXpress EUDR',
    ctaLabel: 'Verify your own supplier plots →',
    ctaUrl,
    pdfShortText: 'Dec 31, 2020 baseline · NatureXpress EUDR',
    pdfCtaLabel: 'Verify supplier plots ->',
    legalNote: DEFAULT_LEGAL_NOTE,
    providerName: PROVIDER_NAME,
    providerUrl: PROVIDER_BASE_URL,
  };
}
