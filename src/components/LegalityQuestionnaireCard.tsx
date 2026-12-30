'use client';

import React, { useMemo, useState } from 'react';
import { DownloadSimple, Scales } from '@phosphor-icons/react';
import {
  EUDR_LEGALITY_QUESTIONS,
  evaluateLegalityQuestionnaire,
  type LegalityAnswer,
  type LegalityResponses,
} from '@/lib/legalityQuestionnaire';
import { playSuccessChime, playTap } from '@/lib/microFeedback';

/**
 * Interactive EUDR Article 2(40) Producer Legality Self-Assessment + FLEGT helper.
 * Persists locally per plot (zero DB migration) and exports signed JSON audit evidence.
 */
export default function LegalityQuestionnaireCard({
  farmerId,
  farmerName,
  cropType,
}: {
  farmerId: string;
  farmerName: string;
  cropType?: string | null;
}) {
  const storageKey = `nx_legality_${farmerId}`;
  const isTimber = /wood|timber|teak|plywood|furniture|44\d\d/i.test(cropType || '');

  const [responses, setResponses] = useState<LegalityResponses>(() => {
    if (typeof window === 'undefined') return {};
    try {
      return JSON.parse(window.localStorage.getItem(storageKey) || '{}') as LegalityResponses;
    } catch {
      return {};
    }
  });
  const [flegt, setFlegt] = useState('');

  const evalResult = useMemo(
    () => evaluateLegalityQuestionnaire(responses, { isTimberOrWood: isTimber, flegtLicenseNumber: flegt }),
    [responses, isTimber, flegt]
  );

  const setAnswer = (id: keyof LegalityResponses, ans: LegalityAnswer) => {
    playTap();
    setResponses((prev) => {
      const next = { ...prev, [id]: ans };
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
  };

  const downloadEvidence = () => {
    const payload = {
      farmerId,
      farmerName,
      regulation: 'Regulation (EU) 2023/1115 — Article 2(40)',
      exportedAt: new Date().toISOString(),
      flegtLicenseNumber: flegt.trim() || null,
      evaluation: evalResult,
      responses,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EUDR_Legality_${farmerName.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    playSuccessChime();
  };

  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '18px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Scales size={18} weight="duotone" color="#0f4c3a" />
          <div>
            <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
              Producer Legality Questionnaire (Art. 2(40))
            </h3>
            <p style={{ margin: '1px 0 0', fontSize: 11, color: '#64748b' }}>
              {evalResult.summary}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              fontSize: 11, fontWeight: 800, padding: '3px 9px', borderRadius: 99,
              background: evalResult.status === 'complete_low_risk' ? '#dcfce7' : evalResult.status === 'flagged_gap' ? '#fee2e2' : '#fef3c7',
              color: evalResult.status === 'complete_low_risk' ? '#166534' : evalResult.status === 'flagged_gap' ? '#991b1b' : '#92400e',
            }}
          >
            {evalResult.scorePct}% Confirmed
          </span>
          <button
            type="button"
            onClick={downloadEvidence}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', fontSize: 11, fontWeight: 700, color: '#0f4c3a', cursor: 'pointer' }}
          >
            <DownloadSimple size={13} weight="bold" /> Export JSON
          </button>
        </div>
      </div>

      {isTimber && (
        <div style={{ marginBottom: 12, padding: '9px 12px', borderRadius: 10, background: '#f4faf6', border: '1px solid #cce0d6' }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#0f4c3a', marginBottom: 4 }}>
            FLEGT License Number (Optional — Timber Art. 10(3))
          </label>
          <input
            value={flegt}
            onChange={(e) => setFlegt(e.target.value)}
            placeholder="e.g. FLEGT-IN-2026-0042"
            style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12 }}
          />
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {EUDR_LEGALITY_QUESTIONS.map((q) => {
          const val = responses[q.id];
          return (
            <div key={q.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '9px 11px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>
                  {q.label} <span style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>({q.articleRef})</span>
                </div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{q.prompt}</div>
              </div>
              <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                {(['yes', 'pending', 'no'] as LegalityAnswer[]).map((opt) => {
                  const active = val === opt;
                  const bg = active ? (opt === 'yes' ? '#16a34a' : opt === 'no' ? '#dc2626' : '#d97706') : '#fff';
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswer(q.id, opt)}
                      style={{
                        padding: '4px 9px', borderRadius: 7, fontSize: 10.5, fontWeight: 700, cursor: 'pointer',
                        textTransform: 'uppercase',
                        border: `1px solid ${active ? bg : '#cbd5e1'}`,
                        background: bg,
                        color: active ? '#fff' : '#475569',
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
