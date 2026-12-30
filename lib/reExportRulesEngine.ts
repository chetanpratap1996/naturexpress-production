// lib/reExportRulesEngine.ts
// Deterministic, versioned EUDR Customs-Code Router for EU operators, downstream traders & re-exporters.
// IMPORTANT: Never guesses when mandatory facts are missing — returns CANNOT_DECIDE with one exact question.
// Note: Every row should be signed off by a qualified Dutch/Belgian customs specialist against live TARIC measures.

export const CURRENT_RULE_VERSION = '2026-12-30.v1';

export type EumemberState = 'NL' | 'BE' | 'DE' | 'FR' | 'IT' | 'ES' | 'OTHER_EU' | 'NON_EU';

export type CompanySize = 'micro_small' | 'medium_large' | 'unknown';

export type CustomsProcedure =
  | 'release_free_circulation' // Import into EU market
  | 'export_outside_eu'        // Export / re-export outside EU
  | 're_import_eu'             // Re-import back into EU
  | 'intra_eu_sale'            // Sale/movement between EU member states (no customs export declaration)
  | 'customs_warehouse_transit' // Bonded warehouse / transit — NOT released for free circulation
  | 'unknown';

export type SupplyChainRole =
  | 'first_operator'            // First placing Annex I product on EU market
  | 'primary_micro_small_eu'    // EU-based micro/small primary producer (simplified declaration)
  | 'downstream_operator_trader' // Product ALREADY placed on EU market under an upstream DDS
  | 'transition_period_stock'   // Goods covered by pre-application transition rules
  | 'unknown';

export type CustomsDocumentCode =
  | 'C716'
  | 'C717'
  | 'Y188'
  | 'Y196'
  | 'C725'
  | 'C720'
  | 'C718'
  | 'OUTSIDE_EUDR_FILING'
  | 'INTRA_EU_NO_CUSTOMS'
  | 'CANNOT_DECIDE';

export interface CustomsRouterInput {
  isAnnexICovered: boolean | null;
  procedure: CustomsProcedure;
  role: SupplyChainRole;
  companySize: CompanySize;
  hasUpstreamDdsReference?: boolean | null;
  commodity?: string;
}

export interface CustomsDecisionResult {
  code: CustomsDocumentCode;
  title: string;
  referenceRequired: 'DDS_REFERENCE' | 'DECLARATION_IDENTIFIER' | 'CONVENTIONAL_OR_SUPPLIER_REF' | 'CONVENTIONAL_99EU' | 'NONE' | 'UNKNOWN';
  conventionalRef?: string;
  confidence: 'deterministic' | 'needs_input';
  missingQuestion?: string;
  explanation: string;
  recordKeepingNote: string;
  ruleId: string;
  ruleVersion: string;
  effectiveDate: string;
  sourceLabel: string;
  sourceUrl: string;
  verificationCaveat: string;
}

export interface RuleCatalogEntry {
  ruleId: string;
  code: CustomsDocumentCode;
  scenario: string;
  referenceNeeded: string;
  effectiveDate: string;
  sourceLabel: string;
  sourceUrl: string;
}

const EC_ROLES_URL =
  'https://green-forum.ec.europa.eu/nature-and-biodiversity/deforestation-regulation-implementation/eudr-roles-and-responsibilities_en';
const EC_TRACES_GUIDE_URL =
  'https://webgate.acceptance.ec.europa.eu/imsoc-guide/tracesnt-help/Content/en/documents-certificates/eudr-information-system-user-guide.html';

const VERIFICATION_CAVEAT =
  'Verify against live EU TARIC measures and your licensed Dutch/Belgian customs broker before lodging declarations. Not legal advice.';

export const EUDR_TARIC_RULE_CATALOG: RuleCatalogEntry[] = [
  {
    ruleId: 'R-C716',
    code: 'C716',
    scenario: 'Operator import or export covered by a full Due Diligence Statement (DDS)',
    referenceNeeded: 'Valid TRACES NT DDS reference number',
    effectiveDate: '2026-12-30',
    sourceLabel: 'EC EUDR Roles & TRACES NT Guide',
    sourceUrl: EC_ROLES_URL,
  },
  {
    ruleId: 'R-C717',
    code: 'C717',
    scenario: 'Micro or small primary operator filing a simplified declaration',
    referenceNeeded: 'Simplified declaration identifier',
    effectiveDate: '2027-06-30',
    sourceLabel: 'Regulation (EU) 2025/2650',
    sourceUrl: EC_ROLES_URL,
  },
  {
    ruleId: 'R-Y188',
    code: 'Y188',
    scenario: 'SME downstream operator or trader exporting goods already covered by upstream DDS',
    referenceNeeded: 'None (no new DDS reference required)',
    effectiveDate: '2026-12-30',
    sourceLabel: 'EC Updated Downstream Export Guidance',
    sourceUrl: EC_ROLES_URL,
  },
  {
    ruleId: 'R-Y196',
    code: 'Y196',
    scenario: 'Non-SME (medium/large) downstream operator or trader exporting goods already covered by upstream DDS',
    referenceNeeded: 'None (no new DDS reference required)',
    effectiveDate: '2026-12-30',
    sourceLabel: 'EC Updated Downstream Export Guidance',
    sourceUrl: EC_ROLES_URL,
  },
  {
    ruleId: 'R-C725',
    code: 'C725',
    scenario: 'Re-import into the EU by an SME downstream operator',
    referenceNeeded: 'Supplier DDS reference or conventional fallback where applicable',
    effectiveDate: '2026-12-30',
    sourceLabel: 'EC EUDR Customs Guidance',
    sourceUrl: EC_TRACES_GUIDE_URL,
  },
  {
    ruleId: 'R-C720',
    code: 'C720',
    scenario: 'Re-import into the EU by a non-SME downstream operator',
    referenceNeeded: 'Supplier DDS reference or conventional fallback where applicable',
    effectiveDate: '2026-12-30',
    sourceLabel: 'EC EUDR Customs Guidance',
    sourceUrl: EC_TRACES_GUIDE_URL,
  },
  {
    ruleId: 'R-C718',
    code: 'C718',
    scenario: 'Export or re-import of eligible transition-period stock',
    referenceNeeded: 'Conventional reference 99EU9999999999',
    effectiveDate: '2026-12-30',
    sourceLabel: 'EC Transitional Provisions Guidance',
    sourceUrl: EC_TRACES_GUIDE_URL,
  },
  {
    ruleId: 'R-WH',
    code: 'OUTSIDE_EUDR_FILING',
    scenario: 'Goods under customs warehouse / transit (not released for free circulation)',
    referenceNeeded: 'No DDS filing required while under suspensive procedure',
    effectiveDate: '2026-12-30',
    sourceLabel: 'EC EUDR Roles & Responsibilities',
    sourceUrl: EC_ROLES_URL,
  },
  {
    ruleId: 'R-INTRA',
    code: 'INTRA_EU_NO_CUSTOMS',
    scenario: 'Intra-EU sale/movement (e.g., Rotterdam → Germany)',
    referenceNeeded: 'No customs export declaration; retain 5-year records & pass ref if first buyer',
    effectiveDate: '2026-12-30',
    sourceLabel: 'Regulation (EU) 2025/2650',
    sourceUrl: EC_ROLES_URL,
  },
];

/**
 * Deterministic customs-code router.
 * Never guesses: if a required fact is missing/unknown, returns CANNOT_DECIDE with one clear question.
 */
export function decideCustomsCode(input: CustomsRouterInput): CustomsDecisionResult {
  const base = {
    ruleVersion: CURRENT_RULE_VERSION,
    effectiveDate: '2026-12-30',
    sourceLabel: 'EC EUDR Roles & TRACES NT Guidance',
    sourceUrl: EC_ROLES_URL,
    verificationCaveat: VERIFICATION_CAVEAT,
  };

  // Q1: Annex I coverage
  if (input.isAnnexICovered === null) {
    return {
      ...base,
      code: 'CANNOT_DECIDE',
      title: 'Missing Annex I Product Scope',
      referenceRequired: 'UNKNOWN',
      confidence: 'needs_input',
      missingQuestion: 'Is the shipment’s HS/CN code covered by EUDR Annex I (coffee, cocoa, rubber, wood, soy, palm oil, cattle — excluding exempted cattle hides/leather)?',
      explanation: 'Cannot determine whether EUDR applies without confirming Annex I scope.',
      recordKeepingNote: 'Document the HS/CN code check for audit defense.',
      ruleId: 'R-NEED-ANNEX1',
    };
  }

  if (!input.isAnnexICovered) {
    return {
      ...base,
      code: 'OUTSIDE_EUDR_FILING',
      title: 'Outside EUDR Scope',
      referenceRequired: 'NONE',
      confidence: 'deterministic',
      explanation: 'Products outside EUDR Annex I (including excluded HS codes such as certain cattle hides/leather under Delegated Reg. (EU) 2026/2102) do not require an EUDR DDS or Y188/Y196 code.',
      recordKeepingNote: 'Retain product classification invoice/TARIC memo showing why EUDR did not apply.',
      ruleId: 'R-OUT-OF-SCOPE',
    };
  }

  // Q2: Customs procedure
  if (input.procedure === 'unknown') {
    return {
      ...base,
      code: 'CANNOT_DECIDE',
      title: 'Missing Customs Procedure',
      referenceRequired: 'UNKNOWN',
      confidence: 'needs_input',
      missingQuestion: 'Is this shipment being released into the EU, moved intra-EU, held in a bonded customs warehouse, exported outside the EU, or re-imported?',
      explanation: 'The required TARIC code depends on the customs procedure for this specific lot.',
      recordKeepingNote: 'Confirm procedure with your customs broker before lodging.',
      ruleId: 'R-NEED-PROC',
    };
  }

  if (input.procedure === 'customs_warehouse_transit') {
    return {
      ...base,
      code: 'OUTSIDE_EUDR_FILING',
      title: 'No EUDR Filing While Under Suspensive Procedure',
      referenceRequired: 'NONE',
      confidence: 'deterministic',
      explanation: 'Goods placed solely in a customs warehouse or transit procedure without release for free circulation generally do not trigger EUDR DDS filing until released onto the EU market or exported from it.',
      recordKeepingNote: 'Track inbound lot dates and quantities so DDS requirements trigger accurately upon eventual release.',
      ruleId: 'R-WH',
    };
  }

  if (input.procedure === 'intra_eu_sale') {
    return {
      ...base,
      code: 'INTRA_EU_NO_CUSTOMS',
      title: 'Intra-EU Movement — No Customs Declaration',
      referenceRequired: input.role === 'first_operator' ? 'DDS_REFERENCE' : 'NONE',
      confidence: 'deterministic',
      explanation:
        input.role === 'first_operator'
          ? 'There is no customs export declaration for intra-EU trade (e.g., Netherlands → Germany). As the operator who placed the lot on the EU market, provide the upstream DDS reference number to your first downstream buyer and track allocated kg.'
          : 'There is no customs export declaration for intra-EU trade (e.g., Netherlands → Germany). Under amended EUDR (Reg. (EU) 2025/2650), subsequent downstream traders retain supplier/customer records and upstream references (where first downstream) for 5 years without filing a new DDS.',
      recordKeepingNote: 'Keep supplier identity, buyer identity, quantity, date, and applicable reference number for 5 years (NVWA / FPS Health audit ready).',
      ruleId: 'R-INTRA',
    };
  }

  // Q3: Supply-chain role on THIS lot
  if (input.role === 'unknown') {
    return {
      ...base,
      code: 'CANNOT_DECIDE',
      title: 'Missing Role on This Lot',
      referenceRequired: 'UNKNOWN',
      confidence: 'needs_input',
      missingQuestion: 'For THIS specific lot, are you (a) placing it on the EU market for the first time, (b) moving transition-period stock, or (c) acting downstream on goods already covered by an upstream DDS?',
      explanation: 'A single trader can be an Operator on Lot A and a Downstream Trader on Lot B. Role must be confirmed per lot.',
      recordKeepingNote: 'Store role determination per lot inside the audit ledger.',
      ruleId: 'R-NEED-ROLE',
    };
  }

  // Transition-period stock
  if (input.role === 'transition_period_stock') {
    return {
      ...base,
      code: 'C718',
      title: 'C718 — Transition-Period Stock',
      referenceRequired: 'CONVENTIONAL_99EU',
      conventionalRef: '99EU9999999999',
      confidence: 'deterministic',
      explanation: 'Eligible goods placed on the EU market during the transition window may use document code C718 with conventional reference 99EU9999999999 for export or re-import declarations.',
      recordKeepingNote: 'Retain dated bills of lading, customs release records, and warehouse receipts proving pre-application placement.',
      ruleId: 'R-C718',
      sourceUrl: EC_TRACES_GUIDE_URL,
    };
  }

  // Micro/small primary operator simplified declaration
  if (input.role === 'primary_micro_small_eu') {
    return {
      ...base,
      code: 'C717',
      title: 'C717 — Simplified Declaration (Micro/Small Primary Operator)',
      referenceRequired: 'DECLARATION_IDENTIFIER',
      confidence: 'deterministic',
      explanation: 'Qualifying micro or small primary operators use code C717 together with their simplified declaration identifier rather than a standard DDS reference number.',
      recordKeepingNote: 'Retain the declaration identifier and supporting land/production records for 5 years.',
      ruleId: 'R-C717',
      effectiveDate: '2027-06-30',
    };
  }

  // First operator (placing on EU market / exporting directly)
  if (input.role === 'first_operator') {
    return {
      ...base,
      code: 'C716',
      title: 'C716 — Full DDS Reference Required',
      referenceRequired: 'DDS_REFERENCE',
      confidence: 'deterministic',
      explanation: 'As the first operator placing the goods on the EU market (or exporting directly as operator), declare TARIC document code C716 together with a valid TRACES NT DDS reference number.',
      recordKeepingNote: 'Keep the DDS reference number, verification code (masked in external exports), plot geolocation, and allocation ledger for 5 years.',
      ruleId: 'R-C716',
    };
  }

  // Downstream operator/trader
  if (input.companySize === 'unknown') {
    return {
      ...base,
      code: 'CANNOT_DECIDE',
      title: 'Company Size Tier Needed (SME vs. Non-SME)',
      referenceRequired: 'UNKNOWN',
      confidence: 'needs_input',
      missingQuestion: 'Is your legal entity classified as an SME (micro/small) or non-SME (medium/large) under EU Directive 2013/34/EU?',
      explanation: 'Downstream export and re-import TARIC codes differ between SME (Y188 / C725) and non-SME (Y196 / C720) entities.',
      recordKeepingNote: 'Document entity size classification annually for audit readiness.',
      ruleId: 'R-NEED-SIZE',
    };
  }

  if (input.procedure === 'export_outside_eu') {
    if (input.companySize === 'micro_small') {
      return {
        ...base,
        code: 'Y188',
        title: 'Y188 — SME Downstream Export (No New DDS Ref)',
        referenceRequired: 'NONE',
        confidence: 'deterministic',
        explanation: 'As an SME downstream operator or trader exporting Annex I goods already placed on the EU market under an upstream DDS, declare Y188 — no new DDS reference number is entered on the export declaration.',
        recordKeepingNote: 'Retain supplier identity, upstream reference (if first downstream), invoice, and exported quantity for 5 years.',
        ruleId: 'R-Y188',
      };
    }
    return {
      ...base,
      code: 'Y196',
      title: 'Y196 — Non-SME Downstream Export (No New DDS Ref)',
      referenceRequired: 'NONE',
      confidence: 'deterministic',
      explanation: 'As a medium/large (non-SME) downstream operator or trader exporting Annex I goods already covered by an upstream DDS, declare Y196 — no new DDS reference number is entered on the export declaration.',
      recordKeepingNote: 'Retain supplier identity, upstream reference (if first downstream), and verify substantiated concerns if any emerge. Archive for 5 years.',
      ruleId: 'R-Y196',
    };
  }

  if (input.procedure === 're_import_eu') {
    if (input.companySize === 'micro_small') {
      return {
        ...base,
        code: 'C725',
        title: 'C725 — SME Downstream Re-Import',
        referenceRequired: 'CONVENTIONAL_OR_SUPPLIER_REF',
        confidence: 'deterministic',
        explanation: 'An SME downstream operator re-importing previously placed EU goods declares C725 with the supplier DDS reference number (or the applicable conventional reference if none was provided downstream).',
        recordKeepingNote: 'Link the re-import entry back to the original outbound export invoice and upstream lot.',
        ruleId: 'R-C725',
        sourceUrl: EC_TRACES_GUIDE_URL,
      };
    }
    return {
      ...base,
      code: 'C720',
      title: 'C720 — Non-SME Downstream Re-Import',
      referenceRequired: 'CONVENTIONAL_OR_SUPPLIER_REF',
      confidence: 'deterministic',
      explanation: 'A medium/large (non-SME) downstream operator re-importing previously placed EU goods declares C720 with the supplier DDS reference number (or the applicable conventional reference if none was provided downstream).',
      recordKeepingNote: 'Link the re-import entry back to the original outbound export invoice and upstream lot.',
      ruleId: 'R-C720',
      sourceUrl: EC_TRACES_GUIDE_URL,
    };
  }

  // Downstream trader doing release_free_circulation is contradictory — ask instead of guessing
  return {
    ...base,
    code: 'CANNOT_DECIDE',
    title: 'Clarify Release vs. Downstream Status',
    referenceRequired: 'UNKNOWN',
    confidence: 'needs_input',
    missingQuestion: 'If you are releasing goods for free circulation in the EU for the first time, select role "First Operator" (C716). If the goods were already released inside the EU, select procedure "Intra-EU Sale" or "Export Outside EU".',
    explanation: 'A lot released for free circulation for the first time normally requires an Operator role, not a Downstream role.',
    recordKeepingNote: 'Verify the previous customs status (T1 vs. Union goods) on the bill of lading.',
    ruleId: 'R-NEED-CLARIFY',
  };
}
