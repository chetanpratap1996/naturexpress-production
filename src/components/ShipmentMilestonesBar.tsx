'use client';

import { useRouter } from 'next/navigation';
import {
  CheckCircle,
  Clock,
  WarningCircle,
  Prohibit,
  Circle,
  ArrowRight,
} from '@phosphor-icons/react';
import {
  getShipmentMilestones,
  getShipmentNextAction,
  type ShipmentActionInput,
  type MilestoneStatus,
  type ActionTone,
} from '@/lib/shipmentActions';

const MILESTONE_STYLES: Record<
  MilestoneStatus,
  { bg: string; border: string; text: string; sub: string; iconColor: string }
> = {
  completed:       { bg: '#f0fdf4', border: '#bbf7d0', text: '#14532d', sub: '#166534', iconColor: '#16a34a' },
  in_progress:     { bg: '#f4f9f6', border: '#cce0d6', text: '#0f4c3a', sub: '#2b5e4c', iconColor: '#0f4c3a' },
  action_required: { bg: '#fffbeb', border: '#fde68a', text: '#78350f', sub: '#92400e', iconColor: '#d97706' },
  blocked:         { bg: '#fef2f2', border: '#fecaca', text: '#7f1d1d', sub: '#991b1b', iconColor: '#dc2626' },
  not_applicable:  { bg: '#fafaf8', border: '#e5e4de', text: '#5c635e', sub: '#7a827c', iconColor: '#a3a8a4' },
};

const TONE_BTN: Record<ActionTone, { bg: string; color: string; border: string }> = {
  danger:  { bg: '#dc2626', color: '#ffffff', border: '#dc2626' },
  warning: { bg: '#d97706', color: '#ffffff', border: '#d97706' },
  primary: { bg: '#0f4c3a', color: '#ffffff', border: '#0f4c3a' },
  success: { bg: '#15803d', color: '#ffffff', border: '#15803d' },
  neutral: { bg: '#37413b', color: '#ffffff', border: '#37413b' },
};

function MilestoneIcon({ status, color }: { status: MilestoneStatus; color: string }) {
  switch (status) {
    case 'completed': return <CheckCircle size={16} weight="duotone" color={color} />;
    case 'in_progress': return <Clock size={16} weight="duotone" color={color} />;
    case 'action_required': return <WarningCircle size={16} weight="duotone" color={color} />;
    case 'blocked': return <Prohibit size={16} weight="duotone" color={color} />;
    case 'not_applicable': return <Circle size={16} weight="regular" color={color} />;
  }
}

export default function ShipmentMilestonesBar({ input }: { input: ShipmentActionInput }) {
  const router = useRouter();
  const milestones = getShipmentMilestones(input);
  const next = getShipmentNextAction(input);
  const btn = TONE_BTN[next.tone];

  return (
    <section
      aria-label="Shipment due diligence progress"
      style={{
        background: '#ffffff',
        border: '1px solid #e5e4de',
        borderRadius: 14,
        padding: '14px 16px',
        marginBottom: 16,
      }}
    >
      {/* State-aware 5-milestone strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 8,
          marginBottom: 12,
        }}
      >
        {milestones.map((m, idx) => {
          const st = MILESTONE_STYLES[m.status];
          const clickable = Boolean(m.href);
          return (
            <button
              key={m.key}
              type="button"
              disabled={!clickable}
              onClick={() => m.href && router.push(m.href)}
              style={{
                padding: '9px 11px',
                borderRadius: 10,
                background: st.bg,
                border: `1px solid ${st.border}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
                textAlign: 'left',
                fontFamily: 'inherit',
                cursor: clickable ? 'pointer' : 'default',
                transition: 'transform 0.12s, box-shadow 0.12s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, width: '100%' }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: st.sub, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  Step {idx + 1}
                </span>
                <MilestoneIcon status={m.status} color={st.iconColor} />
              </div>
              <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: st.text, lineHeight: 1.2 }}>
                {m.title}
              </p>
              <p style={{ margin: 0, fontSize: 11, color: st.sub, lineHeight: 1.25 }}>
                {m.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Plain-English Next Recommended Action */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          paddingTop: 10,
          borderTop: '1px solid #ecebe6',
        }}
      >
        <div style={{ minWidth: 220, flex: 1 }}>
          <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: '#141815' }}>
            Recommended next step: {next.reason}
          </p>
          <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#5c635e' }}>
            {next.nextOutcome}
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push(next.href)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            borderRadius: 8,
            background: btn.bg,
            border: `1px solid ${btn.border}`,
            color: btn.color,
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
            whiteSpace: 'nowrap',
          }}
        >
          {next.label} <ArrowRight size={14} weight="bold" />
        </button>
      </div>
    </section>
  );
}
