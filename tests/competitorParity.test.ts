import { describe, it, expect } from 'vitest';
import { getSupplementaryUnitForHsCode } from '../lib/eudrCatalog';
import { validateInboundDdsReference } from '../lib/ddsReferenceValidator';
import { evaluateLegalityQuestionnaire } from '../lib/legalityQuestionnaire';
import { createPlotCaseEvent, summarizePlotCase } from '../lib/plotCaseTracker';
import { generateTracesXML, validateTracesReadiness } from '../lib/tracesXMLGenerator';

describe('HS-Based Supplementary Units (TRACES NT / Prewave parity)', () => {
  it('maps timber to MTQ, furniture/tyres/cattle to NAR, gloves to PA, coffee to KGM', () => {
    expect(getSupplementaryUnitForHsCode('4407.99').unitCode).toBe('MTQ');
    expect(getSupplementaryUnitForHsCode('4407.99').requiredByTraces).toBe(true);
    expect(getSupplementaryUnitForHsCode('9403.50').unitCode).toBe('NAR');
    expect(getSupplementaryUnitForHsCode('4011.10').unitCode).toBe('NAR');
    expect(getSupplementaryUnitForHsCode('4015.19').unitCode).toBe('PA');
    expect(getSupplementaryUnitForHsCode('0901.11').unitCode).toBe('KGM');
    expect(getSupplementaryUnitForHsCode('0901.11').requiredByTraces).toBe(false);
  });

  it('emits SupplementaryUnit in XML and warns when required by TRACES', () => {
    const sample = {
      companyName: 'Test Wood Exports',
      companyAddress: 'Kochi, India',
      operatorEORI: 'DE123456789012',
      productType: 'Sawn Timber',
      hsCode: '4407.99',
      netMass: 8000,
      originCountry: 'IN',
      dateOfProduction: '2026-01-15',
      referenceNumber: 'DDS-WOOD-001',
      farmers: [{
        farmer_name: 'Plot 1',
        gps_latitude: 11.2,
        gps_longitude: 76.1,
        land_area_hectares: 2,
        satellite_status: 'compliant',
      }],
    };
    const readiness = validateTracesReadiness(sample);
    expect(readiness.warnings.some((w) => w.includes('MTQ'))).toBe(true);
    const xml = generateTracesXML(sample);
    expect(xml).toContain('<SupplementaryUnit code="MTQ" required="true">');
  });
});

describe('Inbound DDS Reference Validator (LiveEO parity)', () => {
  it('accepts valid EU TRACES NT reference and parses year/country', () => {
    const res = validateInboundDdsReference({
      referenceNumber: '26DE0001234567',
      verificationNumber: 'VER8842AB',
    });
    expect(res.validFormat).toBe(true);
    expect(res.inferredYear).toBe(2026);
    expect(res.inferredCountry).toBe('DE');
  });

  it('rejects malformed or missing references', () => {
    expect(validateInboundDdsReference({ referenceNumber: '' }).validFormat).toBe(false);
    expect(validateInboundDdsReference({ referenceNumber: 'INVALID' }).validFormat).toBe(false);
  });
});

describe('EUDR Art. 2(40) Producer Legality Questionnaire + FLEGT', () => {
  it('returns complete_low_risk when all 8 domains are confirmed', () => {
    const res = evaluateLegalityQuestionnaire({
      land_use_rights: 'yes',
      environmental_protection: 'yes',
      forest_rules: 'yes',
      third_party_fpic: 'yes',
      labour_rights: 'yes',
      human_rights: 'yes',
      tax_anti_corruption: 'yes',
      trade_customs: 'yes',
    });
    expect(res.status).toBe('complete_low_risk');
    expect(res.scorePct).toBe(100);
  });

  it('flags legality gap if any domain is answered "no"', () => {
    const res = evaluateLegalityQuestionnaire({ land_use_rights: 'no', labour_rights: 'yes' });
    expect(res.status).toBe('flagged_gap');
    expect(res.failedDomains).toContain('Land-Use & Tenure Rights');
  });

  it('recognizes FLEGT license coverage for timber', () => {
    const res = evaluateLegalityQuestionnaire({}, { isTimberOrWood: true, flegtLicenseNumber: 'FLEGT-IN-2026-01' });
    expect(res.flegtCovered).toBe(true);
    expect(res.status).toBe('complete_low_risk');
  });
});

describe('Plot Case Tracker & Reclassification Audit Trail (Satelligence / Meridia parity)', () => {
  it('tracks flag -> evidence -> High-to-Low reclassification cleanly', () => {
    const e1 = createPlotCaseEvent({ type: 'flag_opened', actor: 'System', note: 'NDVI drop flagged' });
    const e2 = createPlotCaseEvent({ type: 'evidence_attached', actor: 'Field Lead', note: 'Coffee Board RTC attached', evidenceRef: 'RTC-442' });
    const e3 = createPlotCaseEvent({ type: 'reclassified_low_risk', actor: 'Agronomist', note: 'Shade-coffee pruning confirmed' });
    const summary = summarizePlotCase([e1, e2, e3]);
    expect(summary.totalEvents).toBe(3);
    expect(summary.reclassificationCount).toBe(1);
    expect(summary.currentState).toBe('mitigated_low_risk');
  });
});
