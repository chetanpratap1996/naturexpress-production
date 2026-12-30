import { describe, it, expect } from 'vitest';
import {
  stripBase64Whitespace,
  validateSubmitDdsV4Payload,
  parseTracesSoapResponse,
} from '../lib/tracesSoapClient';
import {
  autoHealGeometry,
  buildEudrGeoJSON,
  countGeoJsonVertices,
  validateGeoJsonForTraces,
  type EUDRGeometry,
} from '../lib/geojsonUtils';
import { chunkGeoJSONForTraces } from '../lib/tracesXMLGenerator';
import { evaluateYieldPlausibility } from '../lib/yieldPlausibility';
import { evaluatePlotRiskDecisionTree } from '../lib/riskDecisionTree';
import { signBuyerWebhookPayload, verifyBuyerWebhookSignature } from '../lib/buyerWebhook';

describe('TRACES NT SOAP Landmine Fixes', () => {
  it('strips RFC 2045 line breaks and spaces from Base64 strings', () => {
    const wrapped = 'ABCD\r\nEFGH\n  IJKL\t==';
    expect(stripBase64Whitespace(wrapped)).toBe('ABCDEFGHIJKL==');
  });

  it('rejects producer GeoJSON exceeding TRACES 25 MB limit', () => {
    // ~26 MB decoded equivalent in base64 length (~34.7M chars)
    const oversized = 'A'.repeat(35_000_000);
    const res = validateSubmitDdsV4Payload({
      internalReferenceNumber: 'REF-1',
      descriptionOfGoods: 'Green Coffee',
      hsHeading: '090111',
      netWeightKg: 1000,
      producers: [{ country: 'IN', geometryGeojsonBase64: oversized }],
    });
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('25 MB'))).toBe(true);
  });

  it('decodes XML entities in TRACES SOAP faults', () => {
    const faultXml = `<env:Fault><faultcode>env:Server</faultcode><faultstring>Invalid &apos;Area&apos; &amp; &quot;GeoJSON&quot;</faultstring></env:Fault>`;
    const parsed = parseTracesSoapResponse(faultXml);
    expect(parsed.success).toBe(false);
    expect(parsed.faultString).toBe(`Invalid 'Area' & "GeoJSON"`);
  });
});

describe('GeoJSON TRACES Pre-Flight Audit & Auto-Healer', () => {
  it('flags missing Point Area (default-to-4ha trap) and >4ha Point violation', () => {
    const report = validateGeoJsonForTraces({
      type: 'FeatureCollection',
      features: [
        {
          properties: { ProducerName: 'Small Plot', ProducerCountry: 'IN' },
          geometry: { type: 'Point', coordinates: [75.7382, 12.4244] },
        },
        {
          properties: { ProducerName: 'Large Plot', ProducerCountry: 'IN', Area: 6.5 },
          geometry: { type: 'Point', coordinates: [75.74, 12.43] },
        },
      ],
    });
    expect(report.valid).toBe(false);
    expect(report.issues.some((i) => i.code === 'POINT_MISSING_AREA')).toBe(true);
    expect(report.issues.some((i) => i.code === 'POINT_OVER_4HA')).toBe(true);
  });

  it('detects swapped [lat, lng] coordinates and auto-heals them', () => {
    const swapped: EUDRGeometry = { type: 'Point', coordinates: [12.4244, 75.7382] };
    const report = validateGeoJsonForTraces({
      type: 'FeatureCollection',
      features: [{ properties: { ProducerCountry: 'IN', Area: 1.5 }, geometry: swapped }],
    });
    expect(report.issues.some((i) => i.code === 'SWAPPED_LAT_LNG')).toBe(true);

    const healed = autoHealGeometry(swapped, 43, 1.5);
    expect(healed.geometry).toEqual({ type: 'Point', coordinates: [75.7382, 12.4244] });
    expect(healed.areaHa).toBe(1.5);
  });

  it('preserves MultiPolygon structure during auto-heal and strips internal holes', () => {
    const multi: EUDRGeometry = {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [75.7, 12.4],
            [75.71, 12.4],
            [75.71, 12.41],
            [75.7, 12.41],
            [75.7, 12.4],
          ],
          [
            [75.702, 12.402],
            [75.704, 12.402],
            [75.704, 12.404],
            [75.702, 12.404],
            [75.702, 12.402],
          ],
        ],
        [
          [
            [75.72, 12.42],
            [75.73, 12.42],
            [75.73, 12.43],
            [75.72, 12.43],
            [75.72, 12.42],
          ],
        ],
      ],
    };
    const healed = autoHealGeometry(multi);
    expect(healed.geometry.type).toBe('MultiPolygon');
    if (healed.geometry.type === 'MultiPolygon') {
      expect(healed.geometry.coordinates.length).toBe(2);
      expect(healed.geometry.coordinates[0].length).toBe(1); // hole stripped
    }
    expect(healed.fixesApplied.some((f) => f.includes('hole'))).toBe(true);
  });

  it('catches 6-decimal truncation collapse on microscopic polygon', () => {
    const tiny: EUDRGeometry = {
      type: 'Polygon',
      coordinates: [
        [
          [75.7000001, 12.4000001],
          [75.7000002, 12.4000001],
          [75.7000002, 12.4000002],
          [75.7000001, 12.4000001],
        ],
      ],
    };
    const report = validateGeoJsonForTraces({
      type: 'FeatureCollection',
      features: [{ properties: { ProducerCountry: 'IN', Area: 0.01 }, geometry: tiny }],
    });
    expect(report.valid).toBe(false);
    expect(report.issues.some((i) => i.code === 'PRECISION_COLLAPSE_RISK')).toBe(true);
  });

  it('emits TRACES-recognized ProducerName and rounds Polygon coords to 6 decimals', () => {
    const fc = buildEudrGeoJSON(
      [
        {
          farmer_name: 'Coorg Estate',
          gps_latitude: 12.4244,
          gps_longitude: 75.7382,
          land_area_hectares: 5.2,
          geometry_geojson: {
            type: 'Polygon',
            coordinates: [
              [
                [75.738212345, 12.424412345],
                [75.739212345, 12.424412345],
                [75.739212345, 12.425412345],
                [75.738212345, 12.425412345],
              ],
            ],
          },
        },
      ],
      'IN'
    );
    expect(fc.features[0].properties.ProducerName).toBe('Coorg Estate');
    expect(fc.features[0].properties.ProducerCountry).toBe('IN');
    if (fc.features[0].geometry.type === 'Polygon') {
      expect(fc.features[0].geometry.coordinates[0][0]).toEqual([75.738212, 12.424412]);
    }
    expect(countGeoJsonVertices(fc)).toBe(5);
  });

  it('chunks GeoJSON by vertex count when maxVertices is exceeded', () => {
    const fc = buildEudrGeoJSON(
      Array.from({ length: 6 }, (_, i) => ({
        farmer_name: `Plot-${i}`,
        gps_latitude: 12.4 + i * 0.01,
        gps_longitude: 75.7 + i * 0.01,
        land_area_hectares: 1,
      })),
      'IN'
    );
    const chunks = chunkGeoJSONForTraces(fc, 24 * 1024 * 1024, 2);
    expect(chunks.length).toBe(3);
  });
});

describe('Yield-Plausibility Anti-Laundering Engine', () => {
  it('flags 40 MT coffee on 2 ha as implausible laundering risk', () => {
    const res = evaluateYieldPlausibility({
      productType: 'Arabica Green Coffee',
      hsCode: '090111',
      claimedNetWeightKg: 40_000,
      totalPlotAreaHa: 2,
    });
    expect(res.status).toBe('implausible');
    expect(res.impliedKgPerHa).toBe(20_000);
  });

  it('accepts realistic Coorg coffee yield', () => {
    const res = evaluateYieldPlausibility({
      productType: 'Robusta Coffee',
      claimedNetWeightKg: 12_000,
      totalPlotAreaHa: 10,
    });
    expect(res.status).toBe('plausible');
  });
});

describe('FAO Whisp + Koltiva 5-Step Risk Decision Tree', () => {
  it('clears shade-coffee plot with signed expert override', () => {
    const res = evaluatePlotRiskDecisionTree({
      hasValidGeometry: true,
      satelliteStatus: 'risk',
      jrc2020RiskCategory: 'intact_tree_cover',
      protectedAreaSeverity: 'none',
      shadeCoffeeOverride: {
        reviewedBy: 'Dr. Ramesh K. (Agronomist)',
        reviewedAt: '2026-12-29T00:00:00Z',
        evidenceNote: 'Pre-2020 shade-grown Arabica estate verified via Coffee Board RTC #4421.',
        supportingDocType: 'coffee_board_rtc',
      },
    });
    expect(res.whispCategory).toBe('low');
    expect(res.readyForDds).toBe(true);
    expect(res.fiveStepWorkflow).toHaveLength(5);
  });

  it('blocks WDPA core protected area overlap even with compliant optical status', () => {
    const res = evaluatePlotRiskDecisionTree({
      hasValidGeometry: true,
      satelliteStatus: 'compliant',
      protectedAreaSeverity: 'core',
    });
    expect(res.whispCategory).toBe('high');
    expect(res.readyForDds).toBe(false);
  });
});

describe('EU Buyer Webhook HMAC Signing', () => {
  it('signs and verifies webhook payloads with timing-safe HMAC-SHA256', () => {
    const body = JSON.stringify({ eventType: 'dds.reference_available', shipmentId: 's-1' });
    const ts = Math.floor(Date.now() / 1000);
    const sig = signBuyerWebhookPayload(body, 'whsec_test_123', ts);
    expect(verifyBuyerWebhookSignature(body, sig, 'whsec_test_123')).toBe(true);
    expect(verifyBuyerWebhookSignature(body, sig, 'wrong_secret')).toBe(false);
    expect(verifyBuyerWebhookSignature(`${body} `, sig, 'whsec_test_123')).toBe(false);
  });
});
