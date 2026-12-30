import { describe, it, expect } from 'vitest';
import {
  getCountryBenchmark,
  inferHsCodeFromProduct,
  isLeatherOrHidesExcluded,
} from '../lib/eudrCatalog';
import { traceLotAncestry } from '../lib/lotGenealogy';
import { evaluatePlotRiskDecisionTree } from '../lib/riskDecisionTree';
import { computeEoConsensus } from '../lib/eoConsensusEngine';
import { computePlotGeoId } from '../lib/agstackGeoId';
import {
  autoHealGeometry,
  isPlotEudrGeometryValid,
  type GeoJSONPolygon,
} from '../lib/geojsonUtils';
import {
  generateTracesXML,
  generateTracesSOAPEnvelope,
  validateTracesReadiness,
} from '../lib/tracesXMLGenerator';
import { validateDdsPreflight } from '../lib/ddsPreflightValidator';
import { calculateComplianceScore } from '../lib/scoringEngine';
import { deriveScoringOriginAndSupplier } from '../lib/shipmentScorer';
import { parseIndianLandAreaToHectares } from '../lib/indiaLandUnits';
import { RiskLevel, SupplierType, TraceabilityLevel, PlotSize, ProductType } from '../types';

describe('EUDR Catalog — fail-closed country benchmark & HS code safety', () => {
  it('never defaults missing/empty country to Low-Risk India', () => {
    expect(getCountryBenchmark(null).tier).toBe('Standard');
    expect(getCountryBenchmark('').tier).toBe('Standard');
    expect(getCountryBenchmark(undefined).article13Simplified).toBe(false);
  });

  it('includes all EU-27 member states & XI in Low-Risk benchmark', () => {
    for (const code of ['GR', 'CZ', 'RO', 'BG', 'HR', 'EE', 'LV', 'LT', 'LU', 'MT', 'CY', 'SI', 'SK', 'HU', 'XI']) {
      expect(getCountryBenchmark(code).tier).toBe('Low');
    }
  });

  it('fails closed on unknown product types instead of guessing Coffee HS 0901.11', () => {
    expect(inferHsCodeFromProduct('Black Pepper')).toBe('');
    expect(inferHsCodeFromProduct('Unknown Commodity')).toBe('');
    expect(inferHsCodeFromProduct('')).toBe('');
    expect(inferHsCodeFromProduct('Arabica Coffee')).toBe('0901.11');
  });

  it('flags excluded 2026 leather/hides HS codes', () => {
    expect(isLeatherOrHidesExcluded('4101.20')).toBe(true);
    expect(isLeatherOrHidesExcluded('6403.59')).toBe(true);
    expect(isLeatherOrHidesExcluded('0901.11')).toBe(false);
  });
});

describe('Lot Genealogy DAG — ghost tonnage, missing target & cycle checks', () => {
  it('fails closed when targetLotId does not exist', () => {
    const res = traceLotAncestry([], [], 'non-existent-lot');
    expect(res.allAncestorsVerified).toBe(false);
    expect(res.massBalanceValid).toBe(false);
    expect(res.massBalanceIssues.some((m) => m.includes('not found'))).toBe(true);
  });

  it('detects ghost tonnage when child lot claims more output than incoming edges', () => {
    const res = traceLotAncestry(
      [
        { id: 'f1', lotCode: 'FARM-1', stage: 'farm_harvest', plotVerified: true, totalOutputKg: 1000 },
        { id: 'b1', lotCode: 'BLEND-1', stage: 'blended_export_lot', totalOutputKg: 1200 },
      ],
      [
        { parentLotId: 'f1', childLotId: 'b1', inputRawKg: 1000, outputConvertedKg: 800, conversionFactor: 0.8 },
      ],
      'b1'
    );
    expect(res.massBalanceValid).toBe(false);
    expect(res.massBalanceIssues.some((m) => m.includes('exceeding incoming'))).toBe(true);
  });

  it('rejects non-positive edge weights and reports cycles', () => {
    const res = traceLotAncestry(
      [
        { id: 'a', lotCode: 'LOT-A', stage: 'farm_harvest', plotVerified: true, totalOutputKg: 500 },
        { id: 'b', lotCode: 'LOT-B', stage: 'curing_parchment', totalOutputKg: 400 },
      ],
      [
        { parentLotId: 'a', childLotId: 'b', inputRawKg: 500, outputConvertedKg: 400, conversionFactor: 0.8 },
        { parentLotId: 'b', childLotId: 'a', inputRawKg: -10, outputConvertedKg: 10, conversionFactor: 1.0 },
      ],
      'b'
    );
    expect(res.massBalanceValid).toBe(false);
    expect(res.massBalanceIssues.some((m) => m.includes('non-positive'))).toBe(true);
    expect(res.massBalanceIssues.some((m) => m.includes('Cycle detected'))).toBe(true);
  });
});

describe('FAO Whisp + Koltiva Risk Decision Tree — fail-closed priority invariants', () => {
  it('never classifies satelliteStatus="risk" as low via pre2020 or non_forest flags', () => {
    const res = evaluatePlotRiskDecisionTree({
      hasValidGeometry: true,
      satelliteStatus: 'risk',
      jrc2020RiskCategory: 'non_forest_or_agroforestry',
      pre2020CommodityOrDisturbance: true,
    });
    expect(res.whispCategory).toBe('high');
    expect(res.readyForDds).toBe(false);
  });

  it('never sets readyForDds=true when satellite screening is pending or failed', () => {
    for (const status of ['pending', 'failed'] as const) {
      const res = evaluatePlotRiskDecisionTree({
        hasValidGeometry: true,
        satelliteStatus: status,
        pre2020CommodityOrDisturbance: true,
      });
      expect(res.whispCategory).toBe('more_info_needed');
      expect(res.readyForDds).toBe(false);
    }
  });

  it('does not claim legality docs are linked when hasLegalityDocs is false', () => {
    const res = evaluatePlotRiskDecisionTree({
      hasValidGeometry: true,
      satelliteStatus: 'compliant',
      hasLegalityDocs: false,
    });
    const mitigate = res.fiveStepWorkflow.find((n) => n.stage === 'mitigate');
    expect(mitigate?.summary).not.toContain('records linked.');
  });
});

describe('EO Consensus Engine — optical + JRC risk must not be masked', () => {
  it('does not mask combined JRC + Sentinel-2 optical risk as disputed_false_positive', () => {
    const res = computeEoConsensus({
      jrcGfc2020V4: 'risk',
      sentinel2Optical: 'risk',
      sentinel1Sar: 'unavailable',
      raddRadarAlert: 'unavailable',
      agroforestryContext: true,
    });
    expect(res.verdict).toBe('confirmed_risk');
  });
});

describe('AgStack GeoID & GeoJSON Validation', () => {
  it('computes identical GeoID for clockwise and counter-clockwise uploads of the same polygon', () => {
    const ccw: GeoJSONPolygon = {
      type: 'Polygon',
      coordinates: [[
        [75.7, 12.4],
        [75.71, 12.4],
        [75.71, 12.41],
        [75.7, 12.41],
        [75.7, 12.4],
      ]],
    };
    const cw: GeoJSONPolygon = {
      type: 'Polygon',
      coordinates: [[...ccw.coordinates[0]].reverse()],
    };
    expect(computePlotGeoId(ccw)).toBe(computePlotGeoId(cw));
  });

  it('rejects collinear zero-area polygon rings', () => {
    const res = isPlotEudrGeometryValid({
      gps_latitude: 12.4,
      gps_longitude: 75.7,
      land_area_hectares: 5,
      geometry_geojson: {
        type: 'Polygon',
        coordinates: [[
          [75.7, 12.4],
          [75.71, 12.41],
          [75.72, 12.42],
          [75.7, 12.4],
        ]],
      },
    });
    expect(res.valid).toBe(false);
    expect(res.reason?.toLowerCase()).toContain('zero area');
  });

  it('does not fabricate a 1.0 ha area when auto-healing a Point without area', () => {
    const healed = autoHealGeometry({ type: 'Point', coordinates: [75.7382, 12.4244] });
    expect(healed.areaHa).toBe(0);
    expect(healed.fixesApplied.some((f) => f.includes('area missing'))).toBe(true);
  });
});

describe('TRACES NT XML, SOAP & Preflight Validator', () => {
  const baseData = {
    companyName: 'Test Exporter',
    companyAddress: 'Kodagu, India',
    operatorEORI: 'DE123456789012345',
    productType: 'Green Coffee',
    hsCode: '0901.11',
    netMass: 5000,
    originCountry: 'IN',
    dateOfProduction: '2026-01-10',
    referenceNumber: 'DDS-ACC-001',
    farmers: [
      {
        farmer_name: 'Plot A',
        gps_latitude: 12.42,
        gps_longitude: 75.73,
        land_area_hectares: 2.0,
        satellite_status: 'compliant',
        deforestation_detected: true,
      },
    ],
  };

  it('never emits NEGLIGIBLE risk when deforestation_detected is true', () => {
    const xml = generateTracesXML(baseData);
    expect(xml).not.toContain('<RiskLevel>NEGLIGIBLE</RiskLevel>');
    expect(xml).toContain('<RiskLevel>HIGH</RiskLevel>');
  });

  it('blocks excluded 2026 HS codes and invalid origin countries in readiness & preflight', () => {
    const readiness = validateTracesReadiness({
      ...baseData,
      hsCode: '4101.20',
      originCountry: 'INDIA',
      farmers: [{ ...baseData.farmers[0], deforestation_detected: false }],
    });
    expect(readiness.valid).toBe(false);
    expect(readiness.errors.some((e) => e.includes('excluded'))).toBe(true);
    expect(readiness.errors.some((e) => e.includes('ISO'))).toBe(true);

    const preflight = validateDdsPreflight({
      companyName: 'Test Exporter',
      operatorEori: 'DE1234567890',
      hsCode: '4101.20',
      originCountry: 'INDIA',
      netMassKg: 1000,
      buyerName: 'EU Buyer',
      buyerCountry: 'DE',
      farmerCount: 1,
      compliantCount: 1,
      deforestationRiskCount: 0,
    });
    expect(preflight.canPrepareDraft).toBe(false);
    expect(preflight.issues.some((i) => i.field === 'hsCode')).toBe(true);
    expect(preflight.issues.some((i) => i.field === 'originCountry')).toBe(true);
  });

  it('strips all dots from hsHeading in SOAP envelope', () => {
    const soap = generateTracesSOAPEnvelope({
      ...baseData,
      hsCode: '09.01.11',
      farmers: [{ ...baseData.farmers[0], deforestation_detected: false }],
    });
    expect(soap).toContain('<eudr:hsHeading>090111</eudr:hsHeading>');
  });
});

describe('Scoring Engine & Shipment Scorer — monotonicity & safe defaults', () => {
  it('forces High risk whenever post-2020 deforestation is flagged and avoids "Ready for EU Market"', () => {
    const res = calculateComplianceScore({
      companyName: 'Test Co',
      productType: ProductType.Coffee,
      exportCountry: 'in', // lowercase ISO code
      supplierType: SupplierType.DirectFarmer,
      supplyChainType: 'Direct',
      supplierCount: 1,
      hasGPS: true,
      hasPolygons: true,
      isGpsAvailable: true,
      hasGPSData: true,
      geolocationData: 'ok',
      plotSize: PlotSize.Small,
      deforestationRiskRegion: true,
      isHighDeforestationRisk: true,
      traceabilitySystem: true,
      traceabilityLevel: TraceabilityLevel.Advanced,
      hasLandRecords: true,
      hasThirdPartyCert: true,
      riskAssessmentConducted: true,
      deforestationFreeCert: false,
      isFarmKnown: true,
      hasSupplierList: true,
    });
    expect(res.scoreBreakdown?.countryRisk).toBe(5);
    expect(res.riskLevel).toBe(RiskLevel.High);

    const cleanRes = calculateComplianceScore({
      companyName: 'Test Co',
      productType: ProductType.Coffee,
      exportCountry: 'India',
      supplierType: SupplierType.DirectFarmer,
      supplyChainType: 'Direct',
      supplierCount: 1,
      hasGPS: true,
      hasPolygons: true,
      isGpsAvailable: true,
      hasGPSData: true,
      geolocationData: 'ok',
      plotSize: PlotSize.Small,
      deforestationRiskRegion: false,
      isHighDeforestationRisk: false,
      traceabilitySystem: true,
      traceabilityLevel: TraceabilityLevel.Advanced,
      hasLandRecords: true,
      hasThirdPartyCert: true,
      riskAssessmentConducted: true,
      deforestationFreeCert: true,
      isFarmKnown: true,
      hasSupplierList: true,
    });
    expect(cleanRes.score).toBeGreaterThan(res.score);
    expect(cleanRes.estimatedTime).not.toContain('Ready for EU Market');
  });

  it('defaults missing shipment country_risk_tier to Standard (never Low-Risk India)', () => {
    const derived = deriveScoringOriginAndSupplier({});
    expect(derived.exportCountry).not.toBe('India');
  });
});

describe('India Land Units — unrounded >4ha check & malformed RTC warnings', () => {
  it('checks requiresPolygon on unrounded hectares (4.00004 > 4)', () => {
    const res = parseIndianLandAreaToHectares(4.00004);
    expect(res?.hectares).toBe(4);
    expect(res?.requiresPolygon).toBe(true);
  });

  it('warns on guntas >= 40 and supports compound acres+cents', () => {
    const badGunta = parseIndianLandAreaToHectares('2 acres 45 guntas');
    expect(badGunta?.warning).toContain('40');

    const kerala = parseIndianLandAreaToHectares('2 acres 50 cents');
    expect(kerala?.sourceUnit).toBe('acres+cents');
    expect(kerala?.hectares).toBeCloseTo(1.0117, 3);
  });
});
