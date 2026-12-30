import { describe, it, expect } from 'vitest';
import {
  unkinkSelfIntersectingPolygon,
  detectOverlappingPolygons,
} from '../lib/spatialPowerTools';
import {
  computePlotGeoId,
  deduplicatePlotsByGeoId,
} from '../lib/agstackGeoId';
import {
  buildGs1DigitalLink,
  generateGs1EudrJsonLd,
} from '../lib/gs1JsonLd';
import {
  computeEoConsensus,
  fetchRemoteWhispSecondOpinion,
} from '../lib/eoConsensusEngine';
import type { GeoJSONPolygon } from '../lib/geojsonUtils';

describe('Tier 1 — Spatial Power Tools', () => {
  it('auto-unkinks a bow-tie self-intersecting polygon into 2 clean parts', () => {
    const bowtie: GeoJSONPolygon = {
      type: 'Polygon',
      coordinates: [
        [
          [75.7, 12.4],
          [75.72, 12.42],
          [75.72, 12.4],
          [75.7, 12.42],
          [75.7, 12.4],
        ],
      ],
    };
    const res = unkinkSelfIntersectingPolygon(bowtie);
    expect(res.splitParts).toBeGreaterThanOrEqual(2);
    expect(res.geometry.type).toBe('MultiPolygon');
  });

  it('detects overlapping neighboring polygons mathematically', () => {
    const a: GeoJSONPolygon = {
      type: 'Polygon',
      coordinates: [
        [
          [75.7, 12.4],
          [75.71, 12.4],
          [75.71, 12.41],
          [75.7, 12.41],
          [75.7, 12.4],
        ],
      ],
    };
    const b: GeoJSONPolygon = {
      type: 'Polygon',
      coordinates: [
        [
          [75.705, 12.4],
          [75.715, 12.4],
          [75.715, 12.41],
          [75.705, 12.41],
          [75.705, 12.4],
        ],
      ],
    };
    const overlaps = detectOverlappingPolygons([
      { name: 'Estate A', geometry: a },
      { name: 'Estate B', geometry: b },
    ]);
    expect(overlaps.length).toBe(1);
    expect(overlaps[0].overlapAreaHa).toBeGreaterThan(10);
  });
});

describe('Tier 2 — AgStack GeoID & GS1 JSON-LD', () => {
  it('computes identical deterministic GeoID regardless of polygon ring rotation', () => {
    const p1: GeoJSONPolygon = {
      type: 'Polygon',
      coordinates: [
        [
          [75.7, 12.4],
          [75.71, 12.4],
          [75.71, 12.41],
          [75.7, 12.41],
          [75.7, 12.4],
        ],
      ],
    };
    const p2: GeoJSONPolygon = {
      type: 'Polygon',
      coordinates: [
        [
          [75.71, 12.4],
          [75.71, 12.41],
          [75.7, 12.41],
          [75.7, 12.4],
          [75.71, 12.4],
        ],
      ],
    };
    expect(computePlotGeoId(p1)).toBe(computePlotGeoId(p2));

    const dedup = deduplicatePlotsByGeoId([
      { farmer_name: 'Plot 1', geometry: p1 },
      { farmer_name: 'Plot 1 Copy', geometry: p2 },
    ]);
    expect(dedup.unique.length).toBe(1);
    expect(dedup.duplicates.length).toBe(1);
  });

  it('builds GS1 Digital Link & EUDR JSON-LD passport', () => {
    const link = buildGs1DigitalLink('https://eudr.naturexpress.in/passport', '8901234567890', 'LOT-26A');
    expect(link).toBe('https://eudr.naturexpress.in/passport/01/08901234567890/10/LOT-26A');

    const jsonLd = generateGs1EudrJsonLd({
      shipmentId: 'ship-1',
      internalReferenceNumber: 'NX-2026-01',
      tracesReferenceNumber: '26DE12345678',
      companyName: 'Coorg Coffee Exports',
      operatorEori: 'DE123456789',
      productType: 'Arabica Green Coffee',
      hsCode: '0901.11',
      netWeightKg: 18000,
      originCountry: 'IN',
      destinationCountry: 'DE',
      passportUrl: 'https://eudr.naturexpress.in/passport/tok123',
      gtin: '8901234567890',
      lotNumber: 'LOT-26A',
      plots: [
        {
          farmer_name: 'Estate A',
          land_area_hectares: 3.2,
          satellite_status: 'compliant',
          geometry: { type: 'Point', coordinates: [75.7382, 12.4244] },
        },
      ],
    });
    expect(jsonLd['@type']).toContain('EUDRDueDiligenceNotification');
    expect(jsonLd.productionPlots[0].geoId).toMatch(/^nxgeo_/);
  });
});

describe('Tier 3 — Multi-Source EO Consensus Engine', () => {
  it('detects classic shade-coffee false positive when only JRC flags risk', () => {
    const res = computeEoConsensus({
      sentinel2Optical: 'clear',
      sentinel1Sar: 'clear',
      raddRadarAlert: 'clear',
      jrcGfc2020V4: 'risk',
      agroforestryContext: true,
    });
    expect(res.verdict).toBe('disputed_false_positive');
  });

  it('confirms deforestation risk when SAR + RADD both flag risk', () => {
    const res = computeEoConsensus({
      sentinel2Optical: 'inconclusive',
      sentinel1Sar: 'risk',
      raddRadarAlert: 'risk',
      jrcGfc2020V4: 'risk',
    });
    expect(res.verdict).toBe('confirmed_risk');
    expect(res.agreementScorePct).toBe(100);
  });

  it('returns null gracefully when remote Whisp worker URL is unset', async () => {
    const res = await fetchRemoteWhispSecondOpinion({
      plotId: 'p1',
      geometry: { type: 'Point', coordinates: [75.7, 12.4] },
    });
    expect(res).toBeNull();
  });
});
