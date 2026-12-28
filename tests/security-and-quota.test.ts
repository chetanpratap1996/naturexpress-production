import { describe, it, expect, afterEach } from 'vitest';
import { isValidCronRequest } from '../lib/apiAuth';
import { checkRateLimit } from '../lib/rateLimit';
import { buildCryptographicAuditBundle } from '../lib/auditLocker';
import { DEFAULT_PLAN_LIMITS } from '../lib/planQuota';

describe('apiAuth — constant-time cron secret verification', () => {
  const originalSecret = process.env.CRON_SECRET;

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = originalSecret;
    }
  });

  it('fails closed when CRON_SECRET is unset', () => {
    delete process.env.CRON_SECRET;
    const req = new Request('https://example.com/api/cron/test', {
      headers: { authorization: 'Bearer anything' },
    });
    expect(isValidCronRequest(req)).toBe(false);
  });

  it('accepts exact matching Bearer secret and rejects mismatches/length differences', () => {
    process.env.CRON_SECRET = 'super-secret-cron-token-12345';

    const okReq = new Request('https://example.com/api/cron/test', {
      headers: { authorization: 'Bearer super-secret-cron-token-12345' },
    });
    expect(isValidCronRequest(okReq)).toBe(true);

    const wrongReq = new Request('https://example.com/api/cron/test', {
      headers: { authorization: 'Bearer super-secret-cron-token-99999' },
    });
    expect(isValidCronRequest(wrongReq)).toBe(false);

    const shortReq = new Request('https://example.com/api/cron/test', {
      headers: { authorization: 'Bearer short' },
    });
    expect(isValidCronRequest(shortReq)).toBe(false);

    const missingReq = new Request('https://example.com/api/cron/test');
    expect(isValidCronRequest(missingReq)).toBe(false);
  });
});

describe('rateLimit — sliding-window enforcement', () => {
  it('allows up to maxRequests and blocks overflow with retryAfterSec >= 1', () => {
    const key = `test-rl-${Date.now()}-${Math.random()}`;
    expect(checkRateLimit(key, 3, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 10_000).allowed).toBe(true);

    const blocked = checkRateLimit(key, 3, 10_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  it('isolates buckets by key', () => {
    const keyA = `test-a-${Date.now()}-${Math.random()}`;
    const keyB = `test-b-${Date.now()}-${Math.random()}`;
    expect(checkRateLimit(keyA, 1, 10_000).allowed).toBe(true);
    expect(checkRateLimit(keyA, 1, 10_000).allowed).toBe(false);
    expect(checkRateLimit(keyB, 1, 10_000).allowed).toBe(true);
  });
});

describe('auditLocker — EUDR Art. 12 deterministic SHA-256 sealing', () => {
  const baseInput = {
    shipmentId: 'ship-001',
    userId: 'user-001',
    referenceNumber: 'DDS-2026-AUDIT-1',
    tracesReferenceNumber: '26IN000999',
    geojson: { type: 'FeatureCollection', features: [] },
    farmersEvidence: [{ id: 'f1', satellite_status: 'compliant' }],
    massBalanceSummary: { rawKg: 1000, exportKg: 400 },
  };

  it('produces identical SHA-256 hash for identical payload and changes when tampered', () => {
    const s1 = buildCryptographicAuditBundle(baseInput);
    const s2 = buildCryptographicAuditBundle(baseInput);
    expect(s1.sha256Hash).toMatch(/^[a-f0-9]{64}$/);
    expect(s1.sha256Hash).toBe(s2.sha256Hash);
    expect(s1.plotCount).toBe(1);
    expect(s1.regulation).toContain('2023/1115');

    const tampered = buildCryptographicAuditBundle({
      ...baseInput,
      massBalanceSummary: { rawKg: 1000, exportKg: 401 },
    });
    expect(tampered.sha256Hash).not.toBe(s1.sha256Hash);
  });

  it('sets mandatory 5-year retention window', () => {
    const s = buildCryptographicAuditBundle(baseInput);
    const sealedMs = new Date(s.sealedAt).getTime();
    const retentionMs = new Date(s.retentionUntil).getTime();
    const years = (retentionMs - sealedMs) / (1000 * 60 * 60 * 24 * 365);
    expect(years).toBeGreaterThanOrEqual(4.99);
    expect(years).toBeLessThanOrEqual(5.05);
  });
});

describe('planQuota — plan tier quota sanity', () => {
  it('enforces ascending quota limits from Free to Enterprise', () => {
    const tiers = ['Free', 'Growth', 'Pro', 'Enterprise'] as const;
    for (let i = 0; i < tiers.length - 1; i++) {
      const curr = DEFAULT_PLAN_LIMITS[tiers[i]];
      const next = DEFAULT_PLAN_LIMITS[tiers[i + 1]];
      expect(curr.max_shipments).toBeLessThan(next.max_shipments);
      expect(curr.max_farmers_total).toBeLessThan(next.max_farmers_total);
      expect(curr.max_satellite_checks).toBeLessThan(next.max_satellite_checks);
      expect(curr.max_dds).toBeLessThan(next.max_dds);
    }
    expect(DEFAULT_PLAN_LIMITS.Free.bulk_import).toBe(false);
    expect(DEFAULT_PLAN_LIMITS.Pro.bulk_import).toBe(true);
  });
});
