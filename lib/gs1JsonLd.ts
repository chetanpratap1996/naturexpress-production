// lib/gs1JsonLd.ts — GS1 Web Vocabulary / Digital Link JSON-LD Exporter for EUDR Passports
// Inspired by gs1/EUDR-tool & UNTP (UN Transparency Protocol) interoperability patterns.

import { computePlotGeoId } from './agstackGeoId';
import type { EUDRGeometry } from './geojsonUtils';
import { buildPassportAttribution } from './passportAttribution';

export interface Gs1EudrExportInput {
  shipmentId: string;
  internalReferenceNumber: string;
  tracesReferenceNumber?: string | null;
  companyName: string;
  operatorEori?: string | null;
  productType: string;
  hsCode: string;
  netWeightKg: number;
  originCountry: string;
  destinationCountry?: string | null;
  passportUrl: string;
  gtin?: string | null;
  lotNumber?: string | null;
  isWhiteLabel?: boolean;
  isDemoPreview?: boolean;
  plots: Array<{
    farmer_name: string;
    land_area_hectares: number;
    satellite_status: string;
    geometry: EUDRGeometry;
  }>;
}

/** Build a standards-friendly GS1 Digital Link URL (ISO/IEC 18975) when GTIN is provided */
export function buildGs1DigitalLink(baseUrl: string, gtin: string, lotNumber?: string | null): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanGtin = gtin.replace(/[^0-9]/g, '').padStart(14, '0').slice(-14);
  const lotSegment = lotNumber?.trim() ? `/10/${encodeURIComponent(lotNumber.trim())}` : '';
  return `${cleanBase}/01/${cleanGtin}${lotSegment}`;
}

export function generateGs1EudrJsonLd(input: Gs1EudrExportInput) {
  const digitalLink = input.gtin
    ? buildGs1DigitalLink('https://eudr.naturexpress.in/passport', input.gtin, input.lotNumber)
    : input.passportUrl;
  const attribution = buildPassportAttribution({
    isDemoPreview: Boolean(input.isDemoPreview),
    isWhiteLabel: Boolean(input.isWhiteLabel),
    hsCode: input.hsCode,
    medium: 'jsonld',
  });

  return {
    '@context': [
      'https://ref.gs1.org/gs1/vc/declaration-context.jsonld',
      'https://schema.org/',
    ],
    '@type': ['EUDRDueDiligenceNotification', 'DigitalProductPassport'],
    '@id': digitalLink,
    identifier: input.internalReferenceNumber,
    tracesReferenceNumber: input.tracesReferenceNumber || undefined,
    regulationReference: 'Regulation (EU) 2023/1115',
    dateIssued: new Date().toISOString(),
    issuer: {
      '@type': 'Organization',
      name: input.companyName,
      ...(input.operatorEori ? { eori: input.operatorEori } : {}),
    },
    product: {
      '@type': 'Product',
      name: input.productType,
      hsCode: input.hsCode.replace(/[^0-9]/g, ''),
      netWeight: {
        '@type': 'QuantitativeValue',
        value: input.netWeightKg,
        unitCode: 'KGM',
      },
      countryOfOrigin: input.originCountry.toUpperCase().slice(0, 2),
      ...(input.destinationCountry ? { destinationCountry: input.destinationCountry } : {}),
    },
    digitalPassportUrl: input.passportUrl,
    ...(attribution.showCta
      ? {
          provider: {
            '@type': 'Organization',
            name: attribution.providerName,
            url: attribution.ctaUrl || attribution.providerUrl,
          },
          creator: {
            '@type': 'SoftwareApplication',
            name: attribution.providerName,
            url: attribution.providerUrl,
            applicationCategory: 'BusinessApplication',
          },
        }
      : {
          creator: {
            '@type': 'Organization',
            name: 'NatureXpress',
          },
        }),
    productionPlots: input.plots.map((p, idx) => ({
      '@type': 'ProductionPlace',
      geoId: computePlotGeoId(p.geometry),
      name: p.farmer_name || `Plot-${idx + 1}`,
      areaHectares: p.land_area_hectares,
      screeningStatus: p.satellite_status,
      geometry: p.geometry,
    })),
    dataResidencyNote: attribution.primaryText,
  };
}
