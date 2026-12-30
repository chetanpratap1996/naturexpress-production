// lib/riskDecisionTree.ts — FAO Open Foris Whisp + Koltiva 5-Step EUDR Risk Decision Tree
// Provides an auditable, deterministic convergence-of-evidence classification aligned with:
//   1. FAO Whisp perennial-crop decision tree (risk_pcrop: pre-2020 disturbance => agroforestry!)
//   2. Koltiva 5-step audit workflow: Record -> Flag -> Mitigate -> Re-verify -> Conclude

export type WhispRiskCategory = 'low' | 'high' | 'more_info_needed';

export type FiveStepStage = 'record' | 'flag' | 'mitigate' | 're_verify' | 'conclude';

export interface FiveStepAuditNode {
  stage: FiveStepStage;
  label: string;
  status: 'completed' | 'action_required' | 'blocked' | 'pending';
  summary: string;
}

export interface ShadeCoffeeOverride {
  reviewedBy: string;
  reviewedAt: string;
  evidenceNote: string;
  supportingDocType?: 'coffee_board_rtc' | 'high_res_imagery' | 'field_audit' | 'cooperative_letter';
}

export interface PlotRiskDecisionInput {
  hasValidGeometry: boolean;
  satelliteStatus: 'pending' | 'compliant' | 'risk' | 'failed';
  jrc2020RiskCategory?: 'non_forest_or_agroforestry' | 'intact_tree_cover' | 'deforestation_alert' | 'insufficient_data';
  pre2020CommodityOrDisturbance?: boolean;
  post2020Disturbance?: boolean;
  agroforestryLikely?: boolean;
  falsePositiveMitigated?: boolean;
  sarCloudPenetrationUsed?: boolean;
  protectedAreaSeverity?: 'none' | 'buffer' | 'core';
  hasLegalityDocs?: boolean;
  shadeCoffeeOverride?: ShadeCoffeeOverride | null;
}

export interface PlotRiskDecisionResult {
  whispCategory: WhispRiskCategory;
  concludedStatus: 'negligible_risk' | 'non_negligible_risk' | 'requires_evidence' | 'pending_screening';
  rationale: string;
  fiveStepWorkflow: FiveStepAuditNode[];
  readyForDds: boolean;
}

/**
 * Evaluates a single plot using the FAO Whisp perennial-crop convergence-of-evidence
 * decision tree + Koltiva 5-step audit sequence.
 */
export function evaluatePlotRiskDecisionTree(input: PlotRiskDecisionInput): PlotRiskDecisionResult {
  const overrideActive = Boolean(
    input.shadeCoffeeOverride?.reviewedBy?.trim() &&
    input.shadeCoffeeOverride?.evidenceNote?.trim()
  );

  // Step 1: Whisp convergence-of-evidence classification
  let whispCategory: WhispRiskCategory = 'more_info_needed';
  let rationale = 'Insufficient baseline evidence — additional local verification required.';

  const treeCoverIn2020 =
    input.jrc2020RiskCategory === 'intact_tree_cover' ||
    input.jrc2020RiskCategory === 'deforestation_alert';

  if (input.protectedAreaSeverity === 'core') {
    whispCategory = 'high';
    rationale = 'Plot overlaps a WDPA core protected area — high legal/deforestation risk under EUDR.';
  } else if (overrideActive) {
    whispCategory = 'low';
    rationale = `Expert shade-coffee / agroforestry override signed by ${input.shadeCoffeeOverride!.reviewedBy}: ${input.shadeCoffeeOverride!.evidenceNote}`;
  } else if (
    input.post2020Disturbance ||
    input.jrc2020RiskCategory === 'deforestation_alert' ||
    input.satelliteStatus === 'risk'
  ) {
    whispCategory = 'high';
    rationale = input.sarCloudPenetrationUsed
      ? 'Post-2020 canopy disturbance detected across optical + Sentinel-1 SAR radar.'
      : 'Post-2020 deforestation/disturbance signal detected on plot boundary.';
  } else if (input.satelliteStatus === 'pending' || input.satelliteStatus === 'failed') {
    whispCategory = 'more_info_needed';
    rationale = 'Satellite screening pending or failed — rerun Sentinel-2/1 verification.';
  } else if (input.satelliteStatus === 'compliant') {
    whispCategory = 'low';
    rationale = input.falsePositiveMitigated || input.agroforestryLikely
      ? 'Pre-2020 agroforestry / shade-canopy signature confirmed via multi-sensor screening (false positive mitigated).'
      : 'No post-2020 forest disturbance detected across satellite baseline window.';
  } else if (!treeCoverIn2020 && input.jrc2020RiskCategory === 'non_forest_or_agroforestry') {
    whispCategory = 'low';
    rationale = 'Outside JRC GFC2020 forest boundary with no post-2020 clearing signal.';
  } else if (input.pre2020CommodityOrDisturbance) {
    whispCategory = 'low';
    rationale = 'Pre-2020 commodity footprint/disturbance indicates established agroforestry cycle prior to EUDR cutoff.';
  }

  // Step 2: Koltiva 5-step audit workflow
  const recordStatus: FiveStepAuditNode['status'] = input.hasValidGeometry ? 'completed' : 'action_required';
  const flagStatus: FiveStepAuditNode['status'] =
    input.satelliteStatus === 'pending'
      ? 'pending'
      : input.satelliteStatus === 'failed'
        ? 'action_required'
        : whispCategory === 'high'
          ? 'blocked'
          : 'completed';

  const mitigateStatus: FiveStepAuditNode['status'] =
    overrideActive || input.falsePositiveMitigated
      ? 'completed'
      : whispCategory === 'high'
        ? 'action_required'
        : input.hasLegalityDocs
          ? 'completed'
          : 'pending';

  const reVerifyStatus: FiveStepAuditNode['status'] =
    overrideActive || (input.satelliteStatus === 'compliant' && whispCategory === 'low')
      ? 'completed'
      : whispCategory === 'high'
        ? 'pending'
        : 'pending';

  const readyForDds =
    input.hasValidGeometry &&
    whispCategory === 'low' &&
    input.protectedAreaSeverity !== 'core' &&
    (overrideActive || input.satelliteStatus === 'compliant');

  const concludedStatus: PlotRiskDecisionResult['concludedStatus'] =
    overrideActive && input.protectedAreaSeverity !== 'core'
      ? readyForDds
        ? 'negligible_risk'
        : 'requires_evidence'
      : input.satelliteStatus === 'pending'
        ? 'pending_screening'
        : readyForDds
          ? 'negligible_risk'
          : whispCategory === 'high'
            ? 'non_negligible_risk'
            : 'requires_evidence';

  const fiveStepWorkflow: FiveStepAuditNode[] = [
    {
      stage: 'record',
      label: '1 · Record',
      status: recordStatus,
      summary: input.hasValidGeometry
        ? 'RFC 7946 geolocation & plot area validated.'
        : 'Missing valid GPS point or >4 ha closed polygon.',
    },
    {
      stage: 'flag',
      label: '2 · Flag',
      status: flagStatus,
      summary:
        whispCategory === 'high'
          ? 'Forest/protected-area alert raised for review.'
          : whispCategory === 'low'
            ? 'No unresolved deforestation flags.'
            : 'Awaiting complete satellite screening.',
    },
    {
      stage: 'mitigate',
      label: '3 · Mitigate',
      status: mitigateStatus,
      summary: overrideActive
        ? `Shade-coffee override logged by ${input.shadeCoffeeOverride!.reviewedBy}.`
        : input.falsePositiveMitigated
          ? 'Multi-sensor SAR/seasonal calibration mitigated false positive.'
          : whispCategory === 'high'
            ? 'Upload legality proof, RTC, or signed shade-coffee field override.'
            : input.hasLegalityDocs
              ? 'Legality & land-rights records linked.'
              : 'No legality docs linked yet — upload land-rights proof before EU submission.',
    },
    {
      stage: 're_verify',
      label: '4 · Re-verify',
      status: reVerifyStatus,
      summary: readyForDds
        ? 'Plot cleared after convergence-of-evidence verification.'
        : 'Re-run verification after mitigation evidence is uploaded.',
    },
    {
      stage: 'conclude',
      label: '5 · Conclude',
      status: readyForDds ? 'completed' : whispCategory === 'high' ? 'blocked' : 'pending',
      summary: rationale,
    },
  ];

  return {
    whispCategory,
    concludedStatus,
    rationale,
    fiveStepWorkflow,
    readyForDds,
  };
}
