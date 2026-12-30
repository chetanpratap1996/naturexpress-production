/**
 * lib/plotCaseTracker.ts
 * Zero-cost Remediation Case Tracker & Immutable Reclassification Audit Trail
 * for flagged EUDR plots (comparable to Satelligence Case Tracker & Meridia Verify).
 */

export type CaseEventType =
  | 'flag_opened'
  | 'supplier_contacted'
  | 'evidence_attached'
  | 'reclassified_low_risk'
  | 'reclassified_high_risk'
  | 'case_closed';

export interface PlotCaseEvent {
  id: string;
  type: CaseEventType;
  actor: string;
  note: string;
  previousStatus?: string;
  newStatus?: string;
  evidenceRef?: string;
  createdAt: string;
}

export interface PlotCaseSummary {
  totalEvents: number;
  currentState: 'open' | 'mitigated_low_risk' | 'escalated_high_risk' | 'closed';
  lastUpdatedAt: string | null;
  reclassificationCount: number;
}

export function createPlotCaseEvent(input: Omit<PlotCaseEvent, 'id' | 'createdAt'>): PlotCaseEvent {
  return {
    id: `case_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: input.type,
    actor: input.actor.trim() || 'Compliance Reviewer',
    note: input.note.trim(),
    previousStatus: input.previousStatus,
    newStatus: input.newStatus,
    evidenceRef: input.evidenceRef?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
}

export function summarizePlotCase(events: PlotCaseEvent[]): PlotCaseSummary {
  if (!events || events.length === 0) {
    return {
      totalEvents: 0,
      currentState: 'open',
      lastUpdatedAt: null,
      reclassificationCount: 0,
    };
  }

  const sorted = [...events].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  const reclassificationCount = sorted.filter(
    (e) => e.type === 'reclassified_low_risk' || e.type === 'reclassified_high_risk'
  ).length;

  let currentState: PlotCaseSummary['currentState'] = 'open';
  for (const e of sorted) {
    if (e.type === 'reclassified_low_risk') currentState = 'mitigated_low_risk';
    else if (e.type === 'reclassified_high_risk') currentState = 'escalated_high_risk';
    else if (e.type === 'case_closed') currentState = 'closed';
    else if (e.type === 'flag_opened') currentState = 'open';
  }

  return {
    totalEvents: sorted.length,
    currentState,
    lastUpdatedAt: sorted[sorted.length - 1].createdAt,
    reclassificationCount,
  };
}
