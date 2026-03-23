'use client';

import { useRouter } from 'next/navigation';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface GateState {
  allowed:   boolean;
  used:      number;
  max:       number;
  pct:       number;      // 0-100
  nearLimit: boolean;     // pct >= 80
  atLimit:   boolean;     // used >= max
}

// ─── PlanGate ─────────────────────────────────────────────────────────────────
// Wraps any feature section. If `allowed` is false it blurs the children
// and shows an upgrade overlay.
//
// Usage:
//   <PlanGate allowed={plan === 'Pro'} feature="AI Advisor" requiredPlan="Pro">
//     <AIAdvisorPanel />
//   </PlanGate>
// ─────────────────────────────────────────────────────────────────────────────
export default function PlanGate({
  allowed,
  feature,
  description,
  requiredPlan = 'Pro',
  children,
}: {
  allowed:      boolean;
  feature:      string;
  description:  string;
  requiredPlan?: string;
  children:     React.ReactNode;
}) {
  const router = useRouter();
  if (allowed) return <>{children}</>;

  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 16,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Blurred preview of the locked content */}
      <div
        style={{
          filter:         'blur(4px)',
          opacity:        0.22,
          pointerEvents:  'none',
          userSelect:     'none',
          maxHeight:      160,
          overflow:       'hidden',
        }}
      >
        {children}
      </div>

      {/* Overlay */}
      <div
        style={{
          padding:    '32px 28px',
          textAlign:  'center',
          background: 'linear-gradient(180deg,rgba(248,250,255,0) 0%,#f0f4ff 100%)',
          borderTop:  '1px solid #e8eeff',
          animation:  'nx-fadeIn 0.2s ease both',
        }}
      >
        {/* Lock icon */}
        <div
          style={{
            width:           52,
            height:          52,
            background:      'linear-gradient(135deg,#1a56db,#3b82f6)',
            borderRadius:    15,
            display:         'flex',
            alignItems:      'center',
            justifyContent:  'center',
            margin:          '0 auto 16px',
            color:           '#fff',
            boxShadow:       '0 4px 18px rgba(26,86,219,0.3)',
            cursor:          'pointer',
            transition:      'transform 0.15s',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLDivElement).style.animation = 'nx-wiggle 0.5s ease both';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLDivElement).style.animation = '';
          }}
        >
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2" strokeLinecap="round">
            <rect x="3" y="11" width="18" height="11" rx="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
        </div>

        <h3
          style={{
            margin:        '0 0 7px',
            fontSize:      17,
            fontWeight:    800,
            color:         '#0f172a',
            letterSpacing: '-0.02em',
          }}
        >
          {feature}
        </h3>
        <p style={{ margin: '0 0 5px', fontSize: 13, color: '#475569', lineHeight: 1.6 }}>
          {description}
        </p>
        <p style={{ margin: '0 0 24px', fontSize: 12, color: '#94a3b8' }}>
          Available on{' '}
          <strong style={{ color: '#1a56db' }}>{requiredPlan}</strong>{' '}
          plan and above
        </p>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => router.push('/upgrade')}
            style={{
              background:   'linear-gradient(135deg,#1a56db,#3b82f6)',
              color:        '#fff',
              border:       'none',
              borderRadius: 11,
              padding:      '11px 24px',
              fontSize:     13,
              fontWeight:   700,
              cursor:       'pointer',
              fontFamily:   'inherit',
              boxShadow:    '0 3px 14px rgba(26,86,219,0.32)',
              transition:   'transform 0.15s',
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = ''; }}
          >
            Upgrade to {requiredPlan} →
          </button>
          <button
            onClick={() => router.push('/upgrade')}
            style={{
              background:   '#eff6ff',
              border:       '1px solid #bfdbfe',
              borderRadius: 11,
              padding:      '11px 20px',
              fontSize:     13,
              fontWeight:   600,
              color:        '#1a56db',
              cursor:       'pointer',
              fontFamily:   'inherit',
            }}
          >
            View plans
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── LimitWarning ─────────────────────────────────────────────────────────────
// Inline banner shown when a user is approaching or has hit a plan limit.
// Does NOT block the UI — just warns. Use inside form pages before the form.
//
// Usage:
//   <LimitWarning gate={gate} noun="Shipments" />
// ─────────────────────────────────────────────────────────────────────────────
export function LimitWarning({
  gate,
  noun,
}: {
  gate: GateState;
  noun: string;
}) {
  const router = useRouter();

  if (!gate.nearLimit && !gate.atLimit) return null;

  const isAt = gate.atLimit;

  return (
    <div
      style={{
        display:      'flex',
        alignItems:   'center',
        gap:          12,
        padding:      '12px 16px',
        borderRadius: 12,
        border:       `1px solid ${isAt ? '#fecaca' : '#fde68a'}`,
        background:   isAt ? '#fef2f2' : '#fffbeb',
        animation:    'nx-slideUp 0.25s ease both',
      }}
    >
      {/* Icon */}
      <div style={{ flexShrink: 0 }}>
        {isAt ? (
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        ) : (
          <svg width="16" height="16" fill="#f59e0b" viewBox="0 0 24 24">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
          </svg>
        )}
      </div>

      {/* Text */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: isAt ? '#b91c1c' : '#92400e' }}>
          {isAt
            ? `${noun} limit reached (${gate.used}/${gate.max})`
            : `Approaching ${noun.toLowerCase()} limit — ${gate.used} of ${gate.max} used`}
        </p>
        <p style={{ margin: 0, fontSize: 12, color: isAt ? '#dc2626' : '#b45309', marginTop: 2 }}>
          {isAt
            ? 'Upgrade your plan to create more.'
            : `${gate.max - gate.used} remaining on your current plan.`}
        </p>
      </div>

      {/* CTA */}
      <button
        onClick={() => router.push('/upgrade')}
        style={{
          flexShrink:   0,
          background:   isAt ? '#ef4444' : '#f59e0b',
          color:        '#fff',
          border:       'none',
          borderRadius: 8,
          padding:      '7px 14px',
          fontSize:     12,
          fontWeight:   700,
          cursor:       'pointer',
          fontFamily:   'inherit',
          whiteSpace:   'nowrap',
        }}
      >
        Upgrade →
      </button>
    </div>
  );
}

// ─── FeatureTag ───────────────────────────────────────────────────────────────
// Small inline badge showing which plan unlocks a feature.
// Use next to feature names in settings or pricing tables.
//
// Usage:  <FeatureTag plan="Pro" />
// ─────────────────────────────────────────────────────────────────────────────
export function FeatureTag({ plan }: { plan: string }) {
  const colors: Record<string, { bg: string; text: string; border: string }> = {
    Pro:        { bg: '#eff6ff', text: '#1a56db', border: '#bfdbfe' },
    Basic:      { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
    Enterprise: { bg: '#f5f3ff', text: '#6d28d9', border: '#e9d5ff' },
  };
  const c = colors[plan] ?? colors.Pro;

  return (
    <span
      style={{
        fontSize:     10,
        fontWeight:   700,
        padding:      '2px 8px',
        borderRadius: 100,
        background:   c.bg,
        color:        c.text,
        border:       `1px solid ${c.border}`,
        letterSpacing:'0.04em',
        textTransform:'uppercase',
        display:      'inline-flex',
        alignItems:   'center',
        gap:          4,
      }}
    >
      <svg width="9" height="9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <rect x="3" y="11" width="18" height="11" rx="2"/>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
      {plan}
    </span>
  );
}
