import { describe, expect, it } from 'vitest';
import { decideCustomsCode, EUDR_TARIC_RULE_CATALOG } from '../lib/reExportRulesEngine';
import {
  buildBrokerCsv,
  evaluateReExportLedger,
  getRotterdamDemoPreset,
  maskVerificationCode,
  parseSplitsCsv,
} from '../lib/ddsChainerEngine';

describe('reExportRulesEngine — golden cases', () => {
  it('returns C716 for first operator importing Annex I coffee', () => {
    const res = decideCustomsCode({
      isAnnexICovered: true,
      procedure: 'release_free_circulation',
      role: 'first_operator',
      companySize: 'medium_large',
    });
    expect(res.code).toBe('C716');
    expect(res.referenceRequired).toBe('DDS_REFERENCE');
  });

  it('returns Y188 for SME downstream export and Y196 for non-SME downstream export', () => {
    const sme = decideCustomsCode({
      isAnnexICovered: true,
      procedure: 'export_outside_eu',
      role: 'downstream_operator_trader',
      companySize: 'micro_small',
    });
    const nonSme = decideCustomsCode({
      isAnnexICovered: true,
      procedure: 'export_outside_eu',
      role: 'downstream_operator_trader',
      companySize: 'medium_large',
    });
    expect(sme.code).toBe('Y188');
    expect(sme.referenceRequired).toBe('NONE');
    expect(nonSme.code).toBe('Y196');
    expect(nonSme.referenceRequired).toBe('NONE');
  });

  it('returns C725 / C720 for downstream re-imports', () => {
    expect(
      decideCustomsCode({
        isAnnexICovered: true,
        procedure: 're_import_eu',
        role: 'downstream_operator_trader',
        companySize: 'micro_small',
      }).code
    ).toBe('C725');
    expect(
      decideCustomsCode({
        isAnnexICovered: true,
        procedure: 're_import_eu',
        role: 'downstream_operator_trader',
        companySize: 'medium_large',
      }).code
    ).toBe('C720');
  });

  it('returns C718 (99EU9999999999) for transition stock and C717 for micro/small primary operators', () => {
    const trans = decideCustomsCode({
      isAnnexICovered: true,
      procedure: 'export_outside_eu',
      role: 'transition_period_stock',
      companySize: 'medium_large',
    });
    expect(trans.code).toBe('C718');
    expect(trans.conventionalRef).toBe('99EU9999999999');

    const smallPrimary = decideCustomsCode({
      isAnnexICovered: true,
      procedure: 'release_free_circulation',
      role: 'primary_micro_small_eu',
      companySize: 'micro_small',
    });
    expect(smallPrimary.code).toBe('C717');
  });

  it('returns OUTSIDE_EUDR_FILING for non-Annex-I goods and customs warehouse', () => {
    expect(
      decideCustomsCode({
        isAnnexICovered: false,
        procedure: 'release_free_circulation',
        role: 'first_operator',
        companySize: 'medium_large',
      }).code
    ).toBe('OUTSIDE_EUDR_FILING');

    expect(
      decideCustomsCode({
        isAnnexICovered: true,
        procedure: 'customs_warehouse_transit',
        role: 'downstream_operator_trader',
        companySize: 'medium_large',
      }).code
    ).toBe('OUTSIDE_EUDR_FILING');
  });

  it('returns INTRA_EU_NO_CUSTOMS for Rotterdam → Germany movement', () => {
    const res = decideCustomsCode({
      isAnnexICovered: true,
      procedure: 'intra_eu_sale',
      role: 'downstream_operator_trader',
      companySize: 'medium_large',
    });
    expect(res.code).toBe('INTRA_EU_NO_CUSTOMS');
    expect(res.referenceRequired).toBe('NONE');
  });

  it('never guesses when critical facts are missing (returns CANNOT_DECIDE)', () => {
    expect(
      decideCustomsCode({
        isAnnexICovered: null,
        procedure: 'export_outside_eu',
        role: 'downstream_operator_trader',
        companySize: 'medium_large',
      }).code
    ).toBe('CANNOT_DECIDE');

    expect(
      decideCustomsCode({
        isAnnexICovered: true,
        procedure: 'export_outside_eu',
        role: 'downstream_operator_trader',
        companySize: 'unknown',
      }).code
    ).toBe('CANNOT_DECIDE');

    expect(
      decideCustomsCode({
        isAnnexICovered: true,
        procedure: 'release_free_circulation',
        role: 'downstream_operator_trader',
        companySize: 'medium_large',
      }).code
    ).toBe('CANNOT_DECIDE');
  });

  it('includes official source URLs for every catalog rule', () => {
    expect(EUDR_TARIC_RULE_CATALOG.length).toBeGreaterThanOrEqual(8);
    EUDR_TARIC_RULE_CATALOG.forEach((r) => {
      expect(r.sourceUrl.startsWith('https://')).toBe(true);
    });
  });
});

describe('ddsChainerEngine — allocation ledger & Rotterdam demo', () => {
  it('catches ghost-tonnage over-allocation and malformed reference in broken Rotterdam demo', () => {
    const { master, splits } = getRotterdamDemoPreset(true);
    const report = evaluateReExportLedger(master, splits);
    expect(report.ghostTonnageDetected).toBe(true);
    expect(report.overAllocatedKg).toBe(8_000);
    expect(report.massBalanceValid).toBe(false);
    expect(report.hardBlockers.length).toBeGreaterThanOrEqual(2);
  });

  it('reconciles cleanly to 0 kg remaining on clean Rotterdam demo', () => {
    const { master, splits } = getRotterdamDemoPreset(false);
    const report = evaluateReExportLedger(master, splits);
    expect(report.ghostTonnageDetected).toBe(false);
    expect(report.remainingKg).toBe(0);
    expect(report.utilizationPct).toBe(100);
    expect(report.hardBlockers.length).toBe(0);

    const csv = buildBrokerCsv(report);
    expect(csv).toContain('Y196');
    expect(csv).toContain('Y188');
    expect(csv).toContain('INTRA_EU_NO_CUSTOMS');
  });

  it('handles append-only reversing entries without deleting history', () => {
    const { master, splits } = getRotterdamDemoPreset(false);
    const reversal = {
      ...splits[0],
      id: 'rev-sp-1',
      invoiceNo: 'REV-101',
      reversesSplitId: splits[0].id,
    };
    const report = evaluateReExportLedger(master, [...splits, reversal]);
    expect(report.remainingKg).toBe(35_000);
    expect(report.evaluatedSplits.length).toBe(11);
  });

  it('parses messy broker CSV and masks verification numbers safely', () => {
    const csv = [
      'invoice,buyer,destination,kg',
      'INV-1,Berlin Roasters,DE,12500',
      'INV-2,London Importers,GB,8000',
    ].join('\n');
    const parsed = parseSplitsCsv(csv, 'medium_large');
    expect(parsed.length).toBe(2);
    expect(parsed[0].procedure).toBe('intra_eu_sale');
    expect(parsed[1].procedure).toBe('export_outside_eu');
    expect(maskVerificationCode('NX9V7K2P')).toBe('NX••••2P');
  });
});
