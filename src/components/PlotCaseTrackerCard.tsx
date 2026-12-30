'use client';

import React, { useMemo, useState } from 'react';
import { ClockCounterClockwise, DownloadSimple, Plus } from '@phosphor-icons/react';
import {
  createPlotCaseEvent,
  summarizePlotCase,
  type CaseEventType,
  type PlotCaseEvent,
} from '@/lib/plotCaseTracker';
import { playSuccessChime, playTap } from '@/lib/microFeedback';

const EVENT_LABELS: Record<CaseEventType, string> = {
  flag_opened: 'Flag Opened',
  supplier_contacted: 'Supplier Contacted',
  evidence_attached: 'Evidence Attached',
  reclassified_low_risk: 'Reclassified → Low Risk',
  reclassified_high_risk: 'Reclassified → High Risk',
  case_closed: 'Case Closed',
};

/**
 * Remediation Case Tracker & Immutable Reclassification Audit Trail.
 * Comparable to Satelligence Case Tracker & Meridia Verify plot reclassification.
 */
export default function PlotCaseTrackerCard({
  farmerId,
  farmerName,
}: {
  farmerId: string;
  farmerName: string;
}) {
  const storageKey = `nx_case_events_${farmerId}`;
  const [events, setEvents] = useState<PlotCaseEvent[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(window.localStorage.getItem(storageKey) || '[]') as PlotCaseEvent[];
    } catch {
      return [];
    }
  });
  const [type, setType] = useState<CaseEventType>('evidence_attached');
  const [actor, setActor] = useState('');
  const [note, setNote] = useState('');
  const [evidenceRef, setEvidenceRef] = useState('');

  const summary = useMemo(() => summarizePlotCase(events), [events]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    const ev = createPlotCaseEvent({ type, actor: actor || 'Compliance Team', note, evidenceRef });
    const next = [ev, ...events];
    setEvents(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch { /* ignore */ }
    setNote('');
    setEvidenceRef('');
    playSuccessChime();
  };

  const exportAuditTrail = () => {
    const blob = new Blob([JSON.stringify({ farmerId, farmerName, summary, events }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EUDR_CaseTrail_${farmerName.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    playTap();
  };

  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '18px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ClockCounterClockwise size={18} weight="duotone" color="#0f4c3a" />
          <div>
            <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
              Case Tracker &amp; Reclassification Log
            </h3>
            <p style={{ margin: '1px 0 0', fontSize: 11, color: '#64748b' }}>
              {summary.totalEvents} event(s) · {summary.reclassificationCount} reclassification(s) · State: {summary.currentState.replace(/_/g, ' ')}
            </p>
          </div>
        </div>
        {events.length > 0 && (
          <button
            type="button"
            onClick={exportAuditTrail}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', fontSize: 11, fontWeight: 700, color: '#0f4c3a', cursor: 'pointer' }}
          >
            <DownloadSimple size={13} weight="bold" /> Export Trail
          </button>
        )}
      </div>

      <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CaseEventType)}
            style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, fontFamily: 'inherit', background: '#fff' }}
          >
            {(Object.keys(EVENT_LABELS) as CaseEventType[]).map((k) => (
              <option key={k} value={k}>{EVENT_LABELS[k]}</option>
            ))}
          </select>
          <input
            value={actor}
            onChange={(e) => setActor(e.target.value)}
            placeholder="Reviewer name"
            style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, fontFamily: 'inherit' }}
          />
          <input
            value={evidenceRef}
            onChange={(e) => setEvidenceRef(e.target.value)}
            placeholder="Doc / RTC / Ref # (optional)"
            style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, fontFamily: 'inherit' }}
          />
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            required
            placeholder="Log call with supplier, attached RTC proof, or reason for High → Low reclassification…"
            style={{ flex: '1 1 220px', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, fontFamily: 'inherit' }}
          />
          <button
            type="submit"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '8px 14px', borderRadius: 8, border: 'none', background: '#0f4c3a', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
          >
            <Plus size={14} weight="bold" /> Log Event
          </button>
        </div>
      </form>

      {events.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 220, overflowY: 'auto' }}>
          {events.map((ev) => (
            <div key={ev.id} style={{ padding: '8px 11px', borderRadius: 9, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 11.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                <strong style={{ color: ev.type === 'reclassified_low_risk' ? '#166534' : ev.type === 'reclassified_high_risk' ? '#991b1b' : '#0f172a' }}>
                  {EVENT_LABELS[ev.type]}
                </strong>
                <span style={{ color: '#64748b', fontSize: 10.5 }}>
                  {ev.actor} · {new Date(ev.createdAt).toLocaleDateString('en-IN')}
                </span>
              </div>
              <div style={{ color: '#334155', marginTop: 2 }}>{ev.note}</div>
              {ev.evidenceRef && <div style={{ color: '#0f4c3a', fontSize: 10.5, marginTop: 2 }}>Ref: {ev.evidenceRef}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
