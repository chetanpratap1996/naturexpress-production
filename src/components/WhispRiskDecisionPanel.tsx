'use client';

import { useState, useMemo } from 'react';
import { CheckCircle, WarningCircle, Clock, ShieldCheck } from '@phosphor-icons/react';
import {
  evaluatePlotRiskDecisionTree,
  type ShadeCoffeeOverride,
} from '@/lib/riskDecisionTree';

interface WhispRiskDecisionPanelProps {
  hasValidGeometry: boolean;
  satelliteStatus: 'pending' | 'compliant' | 'risk' | 'failed';
  deforestationDetected: boolean;
  hasLegalityDocs?: boolean;
  initialOverride?: ShadeCoffeeOverride | null;
  onSaveOverride?: (override: ShadeCoffeeOverride) => Promise<void> | void;
}

const NODE_STYLE = {
  completed: { bg: '#dcfce7', border: '#bbf7d0', text: '#15803d', Icon: CheckCircle },
  action_required: { bg: '#fef3c7', border: '#fde68a', text: '#92400e', Icon: WarningCircle },
  blocked: { bg: '#fee2e2', border: '#fecaca', text: '#b91c1c', Icon: WarningCircle },
  pending: { bg: '#f1f5f9', border: '#e2e8f0', text: '#475569', Icon: Clock },
} as const;

export default function WhispRiskDecisionPanel({
  hasValidGeometry,
  satelliteStatus,
  deforestationDetected,
  hasLegalityDocs = false,
  initialOverride = null,
  onSaveOverride,
}: WhispRiskDecisionPanelProps) {
  const [override, setOverride] = useState<ShadeCoffeeOverride | null>(initialOverride);
  const [showForm, setShowForm] = useState(false);
  const [reviewedBy, setReviewedBy] = useState(initialOverride?.reviewedBy || '');
  const [evidenceNote, setEvidenceNote] = useState(initialOverride?.evidenceNote || '');
  const [docType, setDocType] = useState<NonNullable<ShadeCoffeeOverride['supportingDocType']>>(
    initialOverride?.supportingDocType || 'coffee_board_rtc'
  );
  const [saving, setSaving] = useState(false);

  const decision = useMemo(
    () =>
      evaluatePlotRiskDecisionTree({
        hasValidGeometry,
        satelliteStatus,
        post2020Disturbance: deforestationDetected,
        hasLegalityDocs,
        shadeCoffeeOverride: override,
      }),
    [hasValidGeometry, satelliteStatus, deforestationDetected, hasLegalityDocs, override]
  );

  const badgeColors =
    decision.whispCategory === 'low'
      ? { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0', label: 'Whisp Risk: Low' }
      : decision.whispCategory === 'high'
        ? { bg: '#fee2e2', color: '#b91c1c', border: '#fecaca', label: 'Whisp Risk: High' }
        : { bg: '#fef3c7', color: '#92400e', border: '#fde68a', label: 'Whisp Risk: More Info Needed' };

  async function handleSubmitOverride(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewedBy.trim() || !evidenceNote.trim()) return;
    const nextOverride: ShadeCoffeeOverride = {
      reviewedBy: reviewedBy.trim(),
      reviewedAt: new Date().toISOString(),
      evidenceNote: evidenceNote.trim(),
      supportingDocType: docType,
    };
    setSaving(true);
    try {
      await onSaveOverride?.(nextOverride);
      setOverride(nextOverride);
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 14, boxShadow: '0 1px 4px rgba(15,23,42,0.05)', overflow: 'hidden' }}>
      <div style={{ padding: '14px 18px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={16} weight="duotone" color="#0f4c3a" />
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
            5-Step EUDR Risk Decision Tree (FAO Whisp Aligned)
          </p>
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: badgeColors.bg, color: badgeColors.color, border: `1px solid ${badgeColors.border}` }}>
          {badgeColors.label}
        </span>
      </div>

      <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
          {decision.fiveStepWorkflow.map((node) => {
            const st = NODE_STYLE[node.status];
            const Icon = st.Icon;
            return (
              <div
                key={node.stage}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: st.bg,
                  border: `1px solid ${st.border}`,
                  color: st.text,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 800, marginBottom: 4 }}>
                  <Icon size={13} weight="fill" />
                  {node.label}
                </div>
                <p style={{ margin: 0, fontSize: 11, lineHeight: 1.4, opacity: 0.92 }}>
                  {node.summary}
                </p>
              </div>
            );
          })}
        </div>

        {(satelliteStatus === 'risk' || deforestationDetected || override) && (
          <div style={{ paddingTop: 6, borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#475569' }}>
                {override
                  ? `Signed shade-coffee override by ${override.reviewedBy} (${new Date(override.reviewedAt).toLocaleDateString('en-IN')})`
                  : 'False positive on shade-grown coffee / agroforestry? Log a signed expert review override.'}
              </span>
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1px solid #cce0d6',
                  background: '#eaf2ee',
                  color: '#0f4c3a',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {showForm ? 'Cancel' : override ? 'Update Override' : 'Log Shade-Coffee Override'}
              </button>
            </div>

            {showForm && (
              <form onSubmit={handleSubmitOverride} style={{ display: 'flex', flexDirection: 'column', gap: 8, background: '#f8fafc', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    required
                    value={reviewedBy}
                    onChange={(e) => setReviewedBy(e.target.value)}
                    placeholder="Reviewer name & role (e.g. Dr. Ramesh, Agronomist)"
                    style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12 }}
                  />
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as NonNullable<ShadeCoffeeOverride['supportingDocType']>)}
                    style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, background: '#fff' }}
                  >
                    <option value="coffee_board_rtc">Coffee Board / RTC Land Record</option>
                    <option value="high_res_imagery">High-Res Historical Imagery</option>
                    <option value="field_audit">On-Ground Field Audit</option>
                    <option value="cooperative_letter">Cooperative Attestation</option>
                  </select>
                </div>
                <textarea
                  required
                  value={evidenceNote}
                  onChange={(e) => setEvidenceNote(e.target.value)}
                  placeholder="Document why JRC/satellite alert is a shade-canopy false positive and cite supporting evidence…"
                  rows={2}
                  style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, resize: 'vertical' }}
                />
                <div>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{ padding: '7px 14px', borderRadius: 8, border: 'none', background: '#0f4c3a', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                  >
                    {saving ? 'Saving…' : 'Save Signed Override'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
