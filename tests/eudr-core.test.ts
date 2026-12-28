import { describe, it, expect } from 'vitest';
import {
  autoHealGeometry,
  isPlotEudrGeometryValid,
} from '../lib/geojsonUtils';
import {
  INDIA_COMMODITY_CONVERSIONS,
  convertRawToExportKg,
  checkSiloRemainingBalance,
} from '../lib/eudrVerificationEngine';
import {
  validateTracesReadiness,
  generateTracesXML,
  chunkGeoJSONForTraces,
  generateTracesGeoJSON,
} from '../lib/tracesXMLGenerator';
import {
  buildWSSecurityHeader,
  injectWSSecurityIntoSoapEnvelope,
  parseTracesSoapResponse,
} from '../lib/tracesSoapClient';
import { checkProtectedAreaOverlap } from '../lib/satelliteVerifyCore';
import { deriveScoringOriginAndSupplier } from '../lib/shipmentScorer';
import { SupplierType } from '../types';

describe('geojsonUtils — EUDR geometry validation & auto-heal', () => {
  it('closes an open polygon ring and computes positive area', () => {
    const openPoly = {
      type: 'Polygon' as const,
      coordinates: [
        [
          [75.7381234, 12.4241234],
          [75.7411234, 12.4241234],
          [75.7411234, 12.4271234],
          [75.7381234, 12.4271234],
        ],
      ],
    };
    const healed = autoHealGeometry(openPoly);
    const ring = (healed.geometry as { coordinates: number[][][] }).coordinates[0];
    expect(ring[0]).toEqual(ring[ring.length - 1]);
    expect(healed.areaHa).toBeGreaterThan(5);
    expect(healed.fixesApplied.length).toBeGreaterThan(0);
  });

  it('requires Polygon geometry for plots >= 4 ha under EUDR Art. 9', () => {
    const pointOnlyLargePlot = {
      gps_latitude: 12.424123,
      gps_longitude: 75.738123,
      land_area_hectares: 5.5,
      geometry_geojson: null,
    };
    const res = isPlotEudrGeometryValid(pointOnlyLargePlot);
    expect(res.valid).toBe(false);
    expect(res.reason).toBeTruthy();
  });

  it('allows Point geometry for smallholder plots < 4 ha', () => {
    const smallholder = {
      gps_latitude: 12.424123,
      gps_longitude: 75.738123,
      land_area_hectares: 1.8,
      geometry_geojson: null,
    };
    expect(isPlotEudrGeometryValid(smallholder).valid).toBe(true);
  });
});

describe('eudrVerificationEngine — conversion factors & mass balance', () => {
  it('includes cocoa wet->dry 0.40x conversion preset', () => {
    const cocoa = INDIA_COMMODITY_CONVERSIONS.find((c) => c.id === 'cocoa_wet_dry');
    expect(cocoa).toBeDefined();
    expect(cocoa?.factor).toBe(0.4);
    expect(convertRawToExportKg(1000, 0.4)).toBe(400);
  });

  it('prevents double-allocation above remaining silo balance', () => {
    const blocked = checkSiloRemainingBalance({
      totalConvertedKg: 1000,
      alreadyAllocatedKg: 800,
      requestedKg: 250,
      siloStatus: 'clean_open',
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remainingKg).toBe(200);

    const allowed = checkSiloRemainingBalance({
      totalConvertedKg: 1000,
      alreadyAllocatedKg: 800,
      requestedKg: 150,
      siloStatus: 'clean_open',
    });
    expect(allowed.allowed).toBe(true);
  });

  it('blocks allocations from contaminated_locked silos', () => {
    const res = checkSiloRemainingBalance({
      totalConvertedKg: 1000,
      alreadyAllocatedKg: 0,
      requestedKg: 10,
      siloStatus: 'contaminated_locked',
    });
    expect(res.allowed).toBe(false);
  });
});

describe('TRACES NT V4 XML & WS-Security SOAP client', () => {
  const sampleData = {
    companyName: 'NatureXpress Test Exporter',
    companyAddress: 'Kochi, Kerala, India',
    operatorEORI: 'DE123456789012345',
    productType: 'Cocoa beans',
    hsCode: '1801.00',
    netMass: 12000,
    originCountry: 'IN',
    dateOfProduction: '2026-01-15',
    referenceNumber: 'DDS-TEST-2026-001',
    farmers: [
      {
        farmer_name: 'Ramesh Nair',
        gps_latitude: 11.685412,
        gps_longitude: 76.132011,
        land_area_hectares: 1.5,
        satellite_status: 'compliant',
        deforestation_detected: false,
      },
      {
        farmer_name: 'Lakshmi Menon',
        gps_latitude: 11.690001,
        gps_longitude: 76.138002,
        land_area_hectares: 2.1,
        satellite_status: 'compliant',
        deforestation_detected: false,
      },
    ],
  };

  it('validates ready shipment and generates WS-Security SOAP V4 envelope', () => {
    const validation = validateTracesReadiness(sampleData);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);

    const xml = generateTracesXML(sampleData);
    expect(xml).toContain('DDS-TEST-2026-001');
    expect(xml).toContain('1801.00');

    const header = buildWSSecurityHeader('test_user', 'secret_key');
    expect(header).toContain('PasswordDigest');
    expect(header).toContain('wsse:Nonce');

    const soap = injectWSSecurityIntoSoapEnvelope(xml, 'test_user', 'secret_key');
    expect(soap).toContain('SubmitDdsRequest');
    expect(soap).toContain('due-diligence-statement/v4');
    expect(soap).toContain('wsse:Security');
  });

  it('parses both success responses and SOAP faults with actionable hints', () => {
    const okXml = `<soap:Envelope><soap:Body><SubmitDdsResponse><ddsIdentifier>DDS-999</ddsIdentifier><referenceNumber>26IN000123</referenceNumber><verificationNumber>VER-777</verificationNumber><status>SUBMITTED</status></SubmitDdsResponse></soap:Body></soap:Envelope>`;
    const ok = parseTracesSoapResponse(okXml);
    expect(ok.success).toBe(true);
    expect(ok.tracesReferenceNumber).toBe('26IN000123');
    expect(ok.verificationNumber).toBe('VER-777');

    const faultXml = `<soap:Envelope><soap:Body><soap:Fault><faultcode>wsse:FailedAuthentication</faultcode><faultstring>Invalid security password digest</faultstring></soap:Fault></soap:Body></soap:Envelope>`;
    const fault = parseTracesSoapResponse(faultXml);
    expect(fault.success).toBe(false);
    expect(fault.faultCode).toContain('FailedAuthentication');
    expect(fault.actionableHint).toContain('TRACES_USERNAME');
  });

  it('splits oversized GeoJSON FeatureCollections cleanly', () => {
    const fc = generateTracesGeoJSON(sampleData);
    const chunks = chunkGeoJSONForTraces(fc, 100);
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    const totalFeatures = chunks.reduce((sum, c) => sum + c.features.length, 0);
    expect(totalFeatures).toBe(fc.features.length);
  });
});

describe('satelliteVerifyCore — honest protected-area source labeling', () => {
  it('labels heuristic bbox fallback explicitly so auditors are never misled', () => {
    const insideSilentValley = checkProtectedAreaOverlap(11.12, 76.45);
    expect(insideSilentValley.flagged).toBe(true);
    expect(insideSilentValley.severity).toBe('core');
    expect(insideSilentValley.source).toBe('heuristic_bbox');

    const outside = checkProtectedAreaOverlap(12.42, 75.73);
    expect(outside.flagged).toBe(false);
    expect(outside.source).toBe('heuristic_bbox');
  });
});

describe('shipmentScorer — dynamic origin & supplierType derivation', () => {
  it('maps direct India operator shipments to Low-risk India DirectFarmer', () => {
    const res = deriveScoringOriginAndSupplier({
      country_risk_tier: 'low',
      filing_role: 'operator',
    });
    expect(res.exportCountry).toBe('India');
    expect(res.supplierType).toBe(SupplierType.DirectFarmer);
    expect(res.supplyChainType).toBe('Direct');
  });

  it('flags aggregator/middleman/trader shipments as Indirect Trader and respects high risk tier', () => {
    const res = deriveScoringOriginAndSupplier({
      country_risk_tier: 'high',
      filing_role: 'aggregator',
    });
    expect(res.exportCountry).toBe('Other');
    expect(res.supplierType).toBe(SupplierType.Trader);
    expect(res.supplyChainType).toBe('Indirect');
  });
});
