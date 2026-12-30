import { describe, it, expect } from 'vitest';
import { parseSmartFarmerBatch, parseSmartFarmerText } from '../lib/smartFarmerParser';

describe('smartFarmerParser — real-world Indian WhatsApp & Maps intake', () => {
  it('extracts name, village, +91 phone, compound RTC area, survey no., crop, and Google Maps URL', () => {
    const msg = 'Ramesh Gowda, Mudigere, 9845012345, 2 acres 20 guntas, Sy No 45/2, Arabica, https://www.google.com/maps?q=13.1361,75.6420';
    const res = parseSmartFarmerText(msg);

    expect(res.farmerName).toBe('Ramesh Gowda');
    expect(res.village).toBe('Mudigere');
    expect(res.phone).toBe('+919845012345');
    expect(res.surveyNumber).toBe('45/2');
    expect(res.cropType).toBe('Arabica Coffee');
    expect(res.landAreaHa).toBeCloseTo(1.0117, 3);
    expect(res.gpsLatitude).toBeCloseTo(13.1361, 4);
    expect(res.gpsLongitude).toBeCloseTo(75.642, 4);
    expect(res.coordsFromMapsUrl).toBe(true);
    expect(res.confidence).toBe('high');
    expect(res.missingFields).toHaveLength(0);
  });

  it('auto-fixes swapped [lng, lat] coordinates and converts Kerala cents', () => {
    const res = parseSmartFarmerText('Meena Nair, Wayanad, 150 cents, Robusta, 76.1320, 11.6854');
    expect(res.farmerName).toBe('Meena Nair');
    expect(res.coordsSwapped).toBe(true);
    expect(res.gpsLatitude).toBeCloseTo(11.6854, 4);
    expect(res.gpsLongitude).toBeCloseTo(76.132, 4);
    expect(res.landAreaHa).toBeCloseTo(0.607, 3);
    expect(res.requiresPolygon).toBe(false);
  });

  it('flags >4 ha estates as requiring a polygon boundary', () => {
    const res = parseSmartFarmerText('Suresh Shetty, Chikmagalur, 12 acres, Coffee, 13.3161, 75.7720');
    expect(res.landAreaHa).toBeGreaterThan(4);
    expect(res.requiresPolygon).toBe(true);
  });

  it('supports multi-line batch WhatsApp pastes', () => {
    const dump = `Ramesh Gowda, Mudigere, 2 acres 20 guntas, 13.1361, 75.6420
Meena Nair, Wayanad, 150 cents, 76.1320, 11.6854
Suresh Shetty, Chikmagalur, 12 acres, 13.3161, 75.7720`;
    const batch = parseSmartFarmerBatch(dump);
    expect(batch).toHaveLength(3);
    expect(batch.every((p) => p.confidence === 'high')).toBe(true);
  });

  it('treats a multi-line message from one farmer as a single record', () => {
    const single = `Namaste sir
Name: Prakash Hegde
Village: Sakleshpur
Area: 3.2 ha`;
    const batch = parseSmartFarmerBatch(single);
    expect(batch).toHaveLength(1);
    expect(batch[0].landAreaHa).toBe(3.2);
    expect(batch[0].missingFields).toContain('GPS coordinates');
  });

  it('normalizes spoken voice dictation numbers for Indian field clerks', () => {
    const spoken = 'Ramesh Gowda, Mudigere, two acres twenty five guntas, Arabica coffee';
    const res = parseSmartFarmerText(spoken);
    expect(res.landAreaHa).toBeCloseTo(1.0623, 3);
    expect(res.cropType).toBe('Arabica Coffee');
    expect(res.autoFixes.some((f) => f.includes('spoken numbers'))).toBe(true);

    const decimal = parseSmartFarmerText('Meena Nair, Wayanad, one point five hectares, Robusta');
    expect(decimal.landAreaHa).toBeCloseTo(1.5, 3);
  });
});
