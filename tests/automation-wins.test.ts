import { describe, it, expect } from 'vitest';
import { parseIndianLandAreaToHectares } from '../lib/indiaLandUnits';
import { withExponentialRetry } from '../lib/resilientRetry';
import { generatePassportQrSvg, generatePassportQrDataUrl } from '../lib/passportQr';
import { detectFuzzyDuplicateFarmers } from '../lib/farmerDedup';

describe('Indian Land Unit Converter (RTC -> EUDR Hectares)', () => {
  it('converts Karnataka compound "2 Acres 20 Guntas" to exact hectares', () => {
    const res = parseIndianLandAreaToHectares('2 Acres 20 Guntas');
    expect(res).not.toBeNull();
    expect(res!.hectares).toBeCloseTo(1.0117, 3);
    expect(res!.requiresPolygon).toBe(false);
  });

  it('converts Kerala "150 cents" to hectares', () => {
    const res = parseIndianLandAreaToHectares('150 cents');
    expect(res).not.toBeNull();
    expect(res!.hectares).toBeCloseTo(0.607, 3);
  });

  it('flags >4 ha polygon threshold for "12 acres"', () => {
    const res = parseIndianLandAreaToHectares('12 acres');
    expect(res!.hectares).toBeCloseTo(4.8562, 3);
    expect(res!.requiresPolygon).toBe(true);
  });

  it('warns on state-variable Bigha units', () => {
    const res = parseIndianLandAreaToHectares('4 bigha');
    expect(res!.warning).toMatch(/varies by Indian state/i);
  });
});

describe('Resilient Retry Helper', () => {
  it('retries transient 503 errors and succeeds', async () => {
    let attempts = 0;
    const val = await withExponentialRetry(
      async () => {
        attempts++;
        if (attempts < 3) {
          throw Object.assign(new Error('503 Service Unavailable'), { status: 503 });
        }
        return 'ok';
      },
      { baseDelayMs: 10, maxDelayMs: 30, maxAttempts: 3 }
    );
    expect(val).toBe('ok');
    expect(attempts).toBe(3);
  });

  it('does NOT retry non-transient 400 validation errors', async () => {
    let attempts = 0;
    await expect(
      withExponentialRetry(
        async () => {
          attempts++;
          throw Object.assign(new Error('Bad Request'), { status: 400 });
        },
        { baseDelayMs: 10, maxAttempts: 3 }
      )
    ).rejects.toThrow('Bad Request');
    expect(attempts).toBe(1);
  });
});

describe('Buyer Passport QR Code Generator', () => {
  it('generates valid SVG and PNG DataURL QR codes offline', async () => {
    const url = 'https://eudr.naturexpress.in/passport/demo-token-2026';
    const svg = await generatePassportQrSvg(url);
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');

    const dataUrl = await generatePassportQrDataUrl(url);
    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });
});

describe('Fuzzy Duplicate Farmer Detector (fuse.js)', () => {
  it('catches near-duplicate farmer names at close GPS coordinates', () => {
    const dups = detectFuzzyDuplicateFarmers([
      { farmer_name: 'Ramesh Kumar', village: 'Coorg', gps_latitude: 12.4244, gps_longitude: 75.7382 },
      { farmer_name: 'Ramesh Kumarr', village: 'Coorg', gps_latitude: 12.4245, gps_longitude: 75.7383 },
      { farmer_name: 'Priya Nair', village: 'Wayanad', gps_latitude: 11.6854, gps_longitude: 76.132 },
    ]);
    expect(dups.length).toBe(1);
    expect(dups[0].primaryName).toBe('Ramesh Kumar');
    expect(dups[0].duplicateName).toBe('Ramesh Kumarr');
    expect(dups[0].distanceMeters).toBeLessThan(50);
  });
});
