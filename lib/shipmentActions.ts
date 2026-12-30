export type ShipmentWorkflowState =
  | 'missing_farms'
  | 'missing_geolocation'
  | 'satellite_pending'
  | 'deforestation_risk'
  | 'satellite_failed'
  | 'evidence_incomplete'
  | 'ready_for_dds'
  | 'dds_draft'
  | 'dds_submitted'
  | 'dds_reference_available'
  | 'unknown_review';

export type ActionTone = 'danger' | 'warning' | 'primary' | 'success' | 'neutral';

export type MilestoneStatus =
  | 'completed'
  | 'in_progress'
  | 'action_required'
  | 'blocked'
  | 'not_applicable';

export interface ShipmentActionInput {
  id: string;
  shipment_name?: string;
  status?: string | null;
  farmer_count?: number | null;
  compliance_score?: number | null;
  risk_level?: string | null;
  /** Optional rich signals from shipment detail / satellite / DDS queries */
  missing_geolocation_count?: number;
  satellite_pending_count?: number;
  satellite_failed_count?: number;
  deforestation_risk_count?: number;
  evidence_incomplete?: boolean;
  dds_status?: string | null;
  dds_reference_number?: string | null;
}

export interface ShipmentNextAction {
  state: ShipmentWorkflowState;
  label: string;
  reason: string;
  nextOutcome: string;
  href: string;
  tone: ActionTone;
  milestoneStatus: MilestoneStatus;
}

export interface ShipmentMilestone {
  key: 'plots' | 'satellite' | 'evidence' | 'dds' | 'handover';
  title: string;
  subtitle: string;
  status: MilestoneStatus;
  href?: string;
}

function norm(val: unknown): string {
  return String(val ?? '').trim().toLowerCase();
}

/**
 * Pure, deterministic EUDR workflow resolver.
 * Rule: Data completeness (e.g. compliance_score === 100) NEVER by itself implies
 * regulatory compliance or customs clearance. Always distinguishes DDS draft vs
 * submitted vs valid reference number.
 */
export function getShipmentNextAction(input: ShipmentActionInput): ShipmentNextAction {
  const id = input.id;
  const farmerCount = Math.max(0, Number(input.farmer_count ?? 0));
  const missingGeo = Math.max(0, Number(input.missing_geolocation_count ?? 0));
  const riskCount = Math.max(0, Number(input.deforestation_risk_count ?? 0));
  const satFailed = Math.max(0, Number(input.satellite_failed_count ?? 0));
  const satPending = Math.max(0, Number(input.satellite_pending_count ?? 0));
  const riskLevel = norm(input.risk_level);
  const shipStatus = norm(input.status);
  const ddsStatus = norm(input.dds_status);
  const hasDdsRef = Boolean(String(input.dds_reference_number ?? '').trim());
  const score = input.compliance_score == null ? null : Number(input.compliance_score);

  // 1. Valid DDS reference available (distinct from draft/submitted)
  if (hasDdsRef) {
    return {
      state: 'dds_reference_available',
      label: 'Share Reference',
      reason: `DDS reference ${String(input.dds_reference_number).trim()} is recorded for this batch.`,
      nextOutcome: 'Attach or share documentation with your EU buyer or operator.',
      href: `/shipments/${id}#passport`,
      tone: 'success',
      milestoneStatus: 'completed',
    };
  }

  // 2. Deforestation alert / high risk always blocks filing regardless of score
  if (riskCount > 0 || riskLevel === 'high' || riskLevel === 'critical') {
    return {
      state: 'deforestation_risk',
      label: 'Investigate Risk',
      reason:
        riskCount > 0
          ? `${riskCount} plot${riskCount > 1 ? 's have' : ' has'} flagged deforestation risk.`
          : 'This shipment is marked high risk and requires review.',
      nextOutcome: 'Review evidence, record mitigation, or replace affected plots before preparing a DDS.',
      href: `/shipments/${id}`,
      tone: 'danger',
      milestoneStatus: 'blocked',
    };
  }

  // 3. No farms attached yet
  if (farmerCount === 0) {
    return {
      state: 'missing_farms',
      label: 'Add Farms',
      reason: 'No supplier plots are attached to this shipment yet.',
      nextOutcome: 'Import Excel/CSV, KML/GeoJSON, or collect GPS plots to begin verification.',
      href: `/shipments/import?shipment=${id}`,
      tone: 'warning',
      milestoneStatus: 'action_required',
    };
  }

  // 4. Geolocation incomplete
  if (missingGeo > 0) {
    return {
      state: 'missing_geolocation',
      label: 'Fix Geolocation',
      reason: `${missingGeo} plot${missingGeo > 1 ? 's are' : ' is'} missing valid coordinates or required polygon data.`,
      nextOutcome: 'Complete valid geolocation so satellite screening can run accurately.',
      href: `/shipments/${id}`,
      tone: 'warning',
      milestoneStatus: 'action_required',
    };
  }

  // 5. Satellite check failed
  if (satFailed > 0) {
    return {
      state: 'satellite_failed',
      label: 'Retry Screening',
      reason: `Satellite check failed for ${satFailed} plot${satFailed > 1 ? 's' : ''}.`,
      nextOutcome: 'Re-run verification to obtain deforestation screening evidence.',
      href: `/shipments/${id}`,
      tone: 'danger',
      milestoneStatus: 'action_required',
    };
  }

  // 6. Satellite check still pending
  if (satPending > 0 || shipStatus === 'processing') {
    return {
      state: 'satellite_pending',
      label: 'View Screening',
      reason:
        satPending > 0
          ? `Satellite screening is pending for ${satPending} plot${satPending > 1 ? 's' : ''}.`
          : 'Shipment verification is currently processing.',
      nextOutcome: 'Wait for screening results before finalizing due diligence.',
      href: `/shipments/${id}`,
      tone: 'primary',
      milestoneStatus: 'in_progress',
    };
  }

  // 7. DDS submitted — awaiting reference number
  if (ddsStatus === 'submitted' || ddsStatus === 'pending' || ddsStatus === 'approved') {
    return {
      state: 'dds_submitted',
      label: 'Track DDS',
      reason: 'A Due Diligence Statement has been submitted; awaiting or verifying reference number.',
      nextOutcome: 'Confirm the EU TRACES reference number once issued.',
      href: `/dds`,
      tone: 'primary',
      milestoneStatus: 'in_progress',
    };
  }

  // 8. DDS draft created locally
  if (ddsStatus === 'draft') {
    return {
      state: 'dds_draft',
      label: 'Continue DDS',
      reason: 'A draft Due Diligence Statement exists but has not been submitted.',
      nextOutcome: 'Review operator details, export XML, and submit to TRACES NT.',
      href: `/dds`,
      tone: 'primary',
      milestoneStatus: 'in_progress',
    };
  }

  // 9. Evidence or score incomplete (never pretend ready when score < 100 or evidence flagged missing)
  if (input.evidence_incomplete || (score !== null && !Number.isNaN(score) && score < 100)) {
    return {
      state: 'evidence_incomplete',
      label: 'Review Evidence',
      reason:
        score !== null && score < 100
          ? `Readiness is ${Math.round(score)}%. Supporting plot checks or evidence need review.`
          : 'Supporting legality or due diligence evidence is incomplete.',
      nextOutcome: 'Verify plot records and supporting documents before preparing a DDS.',
      href: `/shipments/${id}`,
      tone: 'warning',
      milestoneStatus: 'action_required',
    };
  }

  // 10. All available signals look ready to prepare a DDS draft
  if (farmerCount > 0 && (score === null || score >= 100 || shipStatus === 'completed' || shipStatus === 'paid')) {
    return {
      state: 'ready_for_dds',
      label: 'Prepare DDS',
      reason: 'Plots and available checks are complete. Due Diligence Statement is not yet prepared.',
      nextOutcome: 'Create a DDS draft, review regulatory fields, and prepare submission.',
      href: `/dds/new?shipment_id=${id}`,
      tone: 'primary',
      milestoneStatus: 'action_required',
    };
  }

  return {
    state: 'unknown_review',
    label: 'Open Batch',
    reason: 'Review shipment details and verification records.',
    nextOutcome: 'Confirm plots, risk checks, and due diligence documentation.',
    href: `/shipments/${id}`,
    tone: 'neutral',
    milestoneStatus: 'in_progress',
  };
}

/**
 * State-aware 5-milestone progress tracker for /shipments/[id].
 * Avoids implying a shipment is "cleared" just because a DDS draft exists.
 */
export function getShipmentMilestones(input: ShipmentActionInput): ShipmentMilestone[] {
  const id = input.id;
  const farmerCount = Math.max(0, Number(input.farmer_count ?? 0));
  const missingGeo = Math.max(0, Number(input.missing_geolocation_count ?? 0));
  const riskCount = Math.max(0, Number(input.deforestation_risk_count ?? 0));
  const satFailed = Math.max(0, Number(input.satellite_failed_count ?? 0));
  const satPending = Math.max(0, Number(input.satellite_pending_count ?? 0));
  const riskLevel = norm(input.risk_level);
  const ddsStatus = norm(input.dds_status);
  const hasDdsRef = Boolean(String(input.dds_reference_number ?? '').trim());
  const score = input.compliance_score == null ? null : Number(input.compliance_score);

  const plotsStatus: MilestoneStatus =
    farmerCount === 0
      ? 'action_required'
      : missingGeo > 0
      ? 'action_required'
      : 'completed';

  const plotsSubtitle =
    farmerCount === 0
      ? 'No plots added yet'
      : missingGeo > 0
      ? `${missingGeo} missing geolocation`
      : `${farmerCount} plot${farmerCount > 1 ? 's' : ''} linked`;

  let satStatus: MilestoneStatus = 'not_applicable';
  let satSubtitle = 'Add plots first';
  if (farmerCount > 0) {
    if (riskCount > 0 || riskLevel === 'high' || riskLevel === 'critical') {
      satStatus = 'blocked';
      satSubtitle = riskCount > 0 ? `${riskCount} risk alert${riskCount > 1 ? 's' : ''}` : 'High risk flagged';
    } else if (satFailed > 0) {
      satStatus = 'action_required';
      satSubtitle = `${satFailed} check${satFailed > 1 ? 's' : ''} failed`;
    } else if (satPending > 0) {
      satStatus = 'in_progress';
      satSubtitle = `${satPending} pending`;
    } else {
      satStatus = 'completed';
      satSubtitle = 'Screening complete';
    }
  }

  let evStatus: MilestoneStatus = 'not_applicable';
  let evSubtitle = 'Awaiting screening';
  if (farmerCount > 0) {
    if (satStatus === 'blocked') {
      evStatus = 'blocked';
      evSubtitle = 'Resolve risk first';
    } else if (input.evidence_incomplete) {
      evStatus = 'action_required';
      evSubtitle = 'Documents incomplete';
    } else if (score !== null && !Number.isNaN(score) && score < 100) {
      evStatus = 'action_required';
      evSubtitle = `${Math.round(score)}% readiness`;
    } else if (satStatus === 'completed') {
      evStatus = 'completed';
      evSubtitle = 'Ready for DDS';
    } else {
      evStatus = 'in_progress';
      evSubtitle = 'Under review';
    }
  }

  let ddsMilestone: MilestoneStatus = 'not_applicable';
  let ddsSubtitle = 'Not prepared';
  if (hasDdsRef) {
    ddsMilestone = 'completed';
    ddsSubtitle = `Ref: ${String(input.dds_reference_number).trim()}`;
  } else if (ddsStatus === 'submitted' || ddsStatus === 'pending' || ddsStatus === 'approved') {
    ddsMilestone = 'in_progress';
    ddsSubtitle = 'Submitted (awaiting ref)';
  } else if (ddsStatus === 'draft') {
    ddsMilestone = 'in_progress';
    ddsSubtitle = 'Draft prepared';
  } else if (evStatus === 'completed') {
    ddsMilestone = 'action_required';
    ddsSubtitle = 'Ready to prepare';
  } else if (evStatus === 'blocked') {
    ddsMilestone = 'blocked';
    ddsSubtitle = 'Blocked by risk';
  }

  const handoverStatus: MilestoneStatus = hasDdsRef
    ? 'completed'
    : ddsMilestone === 'in_progress'
    ? 'in_progress'
    : 'not_applicable';

  const handoverSubtitle = hasDdsRef
    ? 'Ready to share'
    : ddsMilestone === 'in_progress'
    ? 'Pending DDS ref'
    : 'Unlocks after DDS';

  return [
    {
      key: 'plots',
      title: 'Supply Chain & Plots',
      subtitle: plotsSubtitle,
      status: plotsStatus,
      href: farmerCount === 0 ? `/shipments/import?shipment=${id}` : `/shipments/${id}`,
    },
    {
      key: 'satellite',
      title: 'Satellite Screening',
      subtitle: satSubtitle,
      status: satStatus,
      href: `/shipments/${id}`,
    },
    {
      key: 'evidence',
      title: 'Evidence & Risk',
      subtitle: evSubtitle,
      status: evStatus,
      href: `/shipments/${id}`,
    },
    {
      key: 'dds',
      title: 'Due Diligence (DDS)',
      subtitle: ddsSubtitle,
      status: ddsMilestone,
      href: hasDdsRef || ddsStatus ? `/dds` : `/dds/new?shipment_id=${id}`,
    },
    {
      key: 'handover',
      title: 'Buyer Handover',
      subtitle: handoverSubtitle,
      status: handoverStatus,
      href: `/shipments/${id}#passport`,
    },
  ];
}
