import { describe, it, expect } from 'vitest';
import { validateDdsPreflight } from '../lib/ddsPreflightValidator';
import { checkIndiaStateBounds } from '../lib/eudrInputNormalizer';

describe('validateDdsPreflight', () => {
  it('blocks filing when deforestation risk or >4ha missing polygon exists', () => {
    const res = validateDdsPreflight({
      companyName: 'Pratwi Exports',
      operatorEori: 'DE1234567890',
      hsCode: '0901.11',
      netMassKg: 5000,
      buyerName: 'Berlin Roasters',
      buyerCountry: 'Germany',
      farmerCount: 4,
      compliantCount: 3,
      deforestationRiskCount: 1,
      missingPolygonOver4HaCount: 1,
    });
    expect(res.canPrepareDraft).toBe(false);
    expect(res.readyForSubmission).toBe(false);
    expect(res.issues.some((i) => i.field === 'deforestation')).toBe(true);
    expect(res.issues.some((i) => i.field === 'polygons')).toBe(true);
  });

  it('passes readyForSubmission when all fields and plots are clean', () => {
    const res = validateDdsPreflight({
      companyName: 'Pratwi Exports',
      operatorEori: 'DE1234567890',
      hsCode: '0901.11',
      netMassKg: 12000,
      buyerName: 'Berlin Roasters',
      buyerCountry: 'Germany',
      farmerCount: 4,
      compliantCount: 4,
      deforestationRiskCount: 0,
      missingPolygonOver4HaCount: 0,
    });
    expect(res.canPrepareDraft).toBe(true);
    expect(res.readyForSubmission).toBe(true);
    expect(res.issues).toHaveLength(0);
  });

  it('warns on missing EORI without blocking draft preparation', () => {
    const res = validateDdsPreflight({
      companyName: 'Pratwi Exports',
      operatorEori: '',
      hsCode: '0901.11',
      netMassKg: 2000,
      buyerName: 'Hamburg Coffee',
      buyerCountry: 'Germany',
      farmerCount: 2,
      compliantCount: 2,
      deforestationRiskCount: 0,
    });
    expect(res.canPrepareDraft).toBe(true);
    expect(res.readyForSubmission).toBe(false);
    expect(res.issues.some((i) => i.field === 'operatorEori')).toBe(true);
  });
});

describe('checkIndiaStateBounds', () => {
  it('accepts Chikmagalur coordinates for Karnataka and flags outliers', () => {
    expect(checkIndiaStateBounds(13.3161, 75.772, 'Karnataka')).toBeNull();
    expect(checkIndiaStateBounds(26.1445, 91.7362, 'Karnataka')).toContain('outside typical Karnataka bounds');
  });
});
