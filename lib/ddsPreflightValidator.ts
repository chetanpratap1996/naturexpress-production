/**
 * lib/ddsPreflightValidator.ts
 * #34 Automation: Pure pre-flight validator for TRACES NT Due Diligence Statements.
 * Catches missing/invalid fields BEFORE submission while keeping final legal filing
 * strictly HUMAN-approved.
 */

import { isLeatherOrHidesExcluded } from './eudrCatalog';

export interface DdsPreflightIssue {
  field: string;
  severity: 'blocker' | 'warning';
  message: string;
}

export interface DdsPreflightInput {
  companyName?: string | null;
  operatorEori?: string | null;
  hsCode?: string | null;
  netMassKg?: number | string | null;
  buyerName?: string | null;
  buyerCountry?: string | null;
  originCountry?: string | null;
  farmerCount: number;
  compliantCount: number;
  deforestationRiskCount: number;
  missingPolygonOver4HaCount?: number;
}

export interface DdsPreflightResult {
  canPrepareDraft: boolean;
  readyForSubmission: boolean;
  issues: DdsPreflightIssue[];
}

export function validateDdsPreflight(input: DdsPreflightInput): DdsPreflightResult {
  const issues: DdsPreflightIssue[] = [];

  if (!String(input.companyName ?? '').trim()) {
    issues.push({
      field: 'companyName',
      severity: 'blocker',
      message: 'Company name is missing — update it under Administration → Company & EORI.',
    });
  }

  const eori = String(input.operatorEori ?? '').trim();
  if (!eori) {
    issues.push({
      field: 'operatorEori',
      severity: 'warning',
      message: 'EORI number is not set yet. EU TRACES NT requires a valid operator EORI before final submission.',
    });
  } else if (eori.length < 8) {
    issues.push({
      field: 'operatorEori',
      severity: 'warning',
      message: `EORI "${eori}" looks too short — double-check your operator registration.`,
    });
  }

  const hs = String(input.hsCode ?? '').trim();
  if (!/^\d{4}(\.\d{2}){0,2}$/.test(hs)) {
    issues.push({
      field: 'hsCode',
      severity: 'blocker',
      message: 'HS code format looks invalid (expected e.g. 0901.11).',
    });
  } else if (isLeatherOrHidesExcluded(hs)) {
    issues.push({
      field: 'hsCode',
      severity: 'blocker',
      message: `HS code ${hs} (cattle hides/skins/leather) was excluded from EUDR Annex I under Delegated Reg (EU) 2026/2102.`,
    });
  }

  if (input.originCountry !== undefined && input.originCountry !== null) {
    const cleanOrigin = String(input.originCountry).trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(cleanOrigin)) {
      issues.push({
        field: 'originCountry',
        severity: 'warning',
        message: `Origin country "${input.originCountry}" should be a 2-letter ISO 3166-1 alpha-2 code (e.g. IN).`,
      });
    }
  }

  const mass = Number(input.netMassKg ?? 0);
  if (!Number.isFinite(mass) || mass <= 0) {
    issues.push({
      field: 'netMassKg',
      severity: 'blocker',
      message: 'Enter a valid Net Mass (kg) greater than 0.',
    });
  }

  if (!String(input.buyerName ?? '').trim()) {
    issues.push({
      field: 'buyerName',
      severity: 'warning',
      message: 'Buyer / consignee name is blank — recommended for buyer handover packets.',
    });
  }

  if (!String(input.buyerCountry ?? '').trim()) {
    issues.push({
      field: 'buyerCountry',
      severity: 'blocker',
      message: 'Destination country is required.',
    });
  }

  if (input.farmerCount === 0) {
    issues.push({
      field: 'farmers',
      severity: 'blocker',
      message: 'Link at least one verified farm plot before generating a DDS.',
    });
  } else if (input.deforestationRiskCount > 0) {
    issues.push({
      field: 'deforestation',
      severity: 'blocker',
      message: `${input.deforestationRiskCount} plot(s) have flagged deforestation risk. Investigate or replace before filing.`,
    });
  } else if (input.compliantCount < input.farmerCount) {
    const pending = input.farmerCount - input.compliantCount;
    issues.push({
      field: 'screening',
      severity: 'warning',
      message: `${pending} plot(s) are not yet marked compliant — complete satellite screening before final submission.`,
    });
  }

  if ((input.missingPolygonOver4HaCount ?? 0) > 0) {
    issues.push({
      field: 'polygons',
      severity: 'blocker',
      message: `${input.missingPolygonOver4HaCount} plot(s) exceed 4 ha without polygon boundaries (required under EUDR Art. 9).`,
    });
  }

  const hasBlockers = issues.some((i) => i.severity === 'blocker');
  const hasWarnings = issues.some((i) => i.severity === 'warning');

  return {
    canPrepareDraft: !hasBlockers,
    readyForSubmission: !hasBlockers && !hasWarnings,
    issues,
  };
}
