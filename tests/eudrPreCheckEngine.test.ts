import { describe, expect, it } from 'vitest';
import {
  autoHealPreCheckPlots,
  buildWhatsAppResurveyMessage,
  countDecimalPlaces,
  evaluatePreCheck,
  findSelfIntersectionVertices,
  parseMessyCsvForAudit,
  parseRawGeoJsonForAudit,
  PRECHECK_DEMO_PRESETS,
} from '../lib/eudrPreCheckEngine';

describe('eudrPreCheckEngine', () => {
  it('counts decimal places accurately without rounding', () => {
    expect(countDecimalPlaces('12.421')).toBe(3);
    expect(countDecimalPlaces('12.421562')).toBe(6);
    expect(countDecimalPlaces('12.4215629')).toBe(7);
    expect(countDecimalPlaces('12')).toBe(0);
    expect(countDecimalPlaces('12.4215° N')).toBe(4);
  });

  it('detects swapped Indian coordinates, low decimal precision, and >4ha point rule in messy CSV', () => {
    const preset = PRECHECK_DEMO_PRESETS.find((p) => p.id === 'messy-coffee')!;
    const { plots } = parseMessyCsvForAudit(preset.content);
    expect(plots.length).toBe(3);

    const report = evaluatePreCheck(plots, 'IN', 'coffee');
    const codes = report.issues.map((i) => i.code);
    expect(codes).toContain('SWAPPED_LAT_LNG');
    expect(codes).toContain('LOW_DECIMAL_PRECISION');
    expect(codes).toContain('POINT_OVER_4HA');
    expect(codes).toContain('AREA_UNIT_CONVERTED');
    expect(report.independentScores.length).toBe(3);
    expect(report.hardBlockers.length).toBeGreaterThan(0);
    expect(report.errorCount).toBeGreaterThanOrEqual(2);
    expect(report.environmentalStatus).toBe('not_checked');
  });

  it('permits >4 ha Point geolocation for cattle establishments under EUDR Art. 9', () => {
    const { plots } = parseMessyCsvForAudit('Ranch A,12.421562,75.738194,12.5 ha');
    const coffeeReport = evaluatePreCheck(plots, 'IN', 'coffee');
    const cattleReport = evaluatePreCheck(plots, 'IN', 'cattle');
    expect(coffeeReport.issues.some((i) => i.code === 'POINT_OVER_4HA' && i.severity === 'error')).toBe(true);
    expect(cattleReport.issues.some((i) => i.code === 'POINT_OVER_4HA' && i.severity === 'info')).toBe(true);
  });

  it('flags self-intersecting bow-tie polygon, locates crossing vertices, and auto-heals it', () => {
    const preset = PRECHECK_DEMO_PRESETS.find((p) => p.id === 'bowtie-polygon')!;
    const plots = parseRawGeoJsonForAudit(preset.content);
    expect(plots.length).toBe(1);

    const ring = (plots[0].geometry as { type: 'Polygon'; coordinates: number[][][] }).coordinates[0];
    expect(findSelfIntersectionVertices(ring).length).toBeGreaterThan(0);

    const before = evaluatePreCheck(plots);
    expect(before.issues.some((i) => i.code === 'SELF_INTERSECTION')).toBe(true);
    expect(before.hardBlockers.length).toBeGreaterThan(0);

    const waMsg = buildWhatsAppResurveyMessage(plots, before);
    expect(waMsg).toContain('bow-tie');

    const { healedPlots, fixesApplied } = autoHealPreCheckPlots(plots);
    expect(fixesApplied.length).toBeGreaterThan(0);

    const after = evaluatePreCheck(healedPlots);
    expect(after.issues.some((i) => i.code === 'SELF_INTERSECTION')).toBe(false);
    expect(after.independentScores[0].score).toBe(100);
  });

  it('keeps environmental screening unverified on clean geometry (never fake compliant)', () => {
    const preset = PRECHECK_DEMO_PRESETS.find((p) => p.id === 'clean-estate')!;
    const plots = parseRawGeoJsonForAudit(preset.content);
    const report = evaluatePreCheck(plots);
    expect(report.errorCount).toBe(0);
    expect(report.warningCount).toBe(0);
    expect(report.independentScores[0].score).toBe(100);
    expect(report.independentScores[1].score).toBe(100);
    expect(report.environmentalStatus).toBe('not_checked');
    expect(report.verdict).toBe('Geometry Valid — Further Review Required');
  });

  it('caps free unauthenticated batch at 5 plots', () => {
    const csv = [
      'name,lat,lng,area',
      'P1,12.421111,75.731111,1',
      'P2,12.422222,75.732222,1',
      'P3,12.423333,75.733333,1',
      'P4,12.424444,75.734444,1',
      'P5,12.425555,75.735555,1',
      'P6,12.426666,75.736666,1',
    ].join('\n');
    const { plots, truncatedCount } = parseMessyCsvForAudit(csv);
    expect(plots.length).toBe(5);
    expect(truncatedCount).toBe(1);
  });
});
