import { describe, it, expect } from 'vitest';
import { parseAreaToHectares, parseCoordinateValue, normalizeCoordinatePair } from '../lib/eudrInputNormalizer';

describe('parseAreaToHectares', () => {
  it('converts Indian local units accurately', () => {
    expect(parseAreaToHectares('10', 'Land Area (Acres)').hectares).toBeCloseTo(4.0469, 3);
    expect(parseAreaToHectares('100 cents').hectares).toBeCloseTo(0.4047, 3);
    expect(parseAreaToHectares('40 gunthas').hectares).toBeCloseTo(0.4047, 3);
    expect(parseAreaToHectares('2.5 ha').hectares).toBe(2.5);
    expect(parseAreaToHectares('1,000 sq m').hectares).toBe(0.1);
  });

  it('flags invalid or empty values cleanly', () => {
    expect(parseAreaToHectares('').hectares).toBeNull();
    expect(parseAreaToHectares('-3').hectares).toBeNull();
    expect(parseAreaToHectares('N/A').hectares).toBeNull();
  });
});

describe('parseCoordinateValue', () => {
  it('parses DMS strings with hemisphere letters', () => {
    const res = parseCoordinateValue(`13°18'57.6"N`);
    expect(res.fromDms).toBe(true);
    expect(res.value).toBeCloseTo(13.316, 3);
  });

  it('parses decimal strings with degree symbol and commas', () => {
    const res = parseCoordinateValue('75.7720° E');
    expect(res.fromDms).toBe(false);
    expect(res.value).toBeCloseTo(75.772, 4);
  });
});

describe('normalizeCoordinatePair', () => {
  it('detects and auto-fixes swapped Indian lat/lng', () => {
    const res = normalizeCoordinatePair('75.7720', '13.3161');
    expect(res.error).toBeUndefined();
    expect(res.swapped).toBe(true);
    expect(res.latitude).toBeCloseTo(13.3161, 4);
    expect(res.longitude).toBeCloseTo(75.772, 4);
  });

  it('rejects null island (0, 0)', () => {
    const res = normalizeCoordinatePair(0, 0);
    expect(res.error).toBe('Coordinates cannot be (0, 0)');
  });
});
