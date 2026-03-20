'use client';

import { useRouter } from 'next/navigation';
// Inline type — no external hook dependency
interface PlanGateResult {
  allowed: boolean; used: number; max: number;
  pct: number; nearLimit: boolean; atLimit: boolean;
}

// ─── Usage meter bar shown inside cards ──────────────────────────────────────
export function UsageMeter({
  label, used, max, color = '#1a56db'
}: { label: string; used: number; max: number; color?: string }) {
  const pct     = max > 0 ? Math.min(Math.round((used / max) * 100), 100) : 0;
  const barColor = pct >= 100 ? '#ef4444' : pct >= 80 ? '#f97316' : color;

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 500 }}>{label}</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: barColor }}>{used} / {max}</span>
      </div>
      <div style={{ height: 4, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: 99, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  );
}

// ─── Inline "near limit" warning banner ──────────────────────────────────────
export function LimitWarning({ gate, noun }: { gate: PlanGateResult; noun: string }) {
  const router = useRouter();
  if (!gate.nearLimit && !gate.atLimit) return null;

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: 12, padding: '10px 14px', borderRadius: 10, flexWrap: 'wrap',
      background: gate.atLimit ? '#fef2f2' : '#fffbeb',
      border: `1px solid ${gate.atLimit ? '#fecaca' : '#fde68a'}`,
      marginBottom: 12,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 16 }}>{gate.atLimit ? '🚫' : '⚠️'}</span>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: gate.atLimit ? '#b91c1c' : '#92400e' }}>
          {gate.atLimit
            ? `${noun} limit reached (${gate.used}/${gate.max}) — upgrade to add more`
            : `${gate.used}/${gate.max} ${noun.toLowerCase()} used — ${gate.max - gate.used} remaining`}
        </p>
      </div>
      {gate.atLimit && (
        <button onClick={() => router.push('/upgrade')}
          style={{ background: '#1a56db', color: '#fff', border: 'none', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
          Upgrade →
        </button>
      )}
    </div>
  );
}

// ─── Full paywall overlay — wraps any component ───────────────────────────────
interface PlanGateProps {
  allowed: boolean;
  feature: string;           // "AI Advisor"
  description: string;       // "Analyse compliance gaps with Claude AI"
  requiredPlan?: string;     // "Pro"
  children: React.ReactNode;
  compact?: boolean;         // smaller overlay for tabs/buttons
}

export default function PlanGate({ allowed, feature, description, requiredPlan = 'Pro', children, compact = false }: PlanGateProps) {
  const router = useRouter();

  if (allowed) return <>{children}</>;

  if (compact) return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div style={{ opacity: 0.4, pointerEvents: 'none', userSelect: 'none' }}>{children}</div>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(255,255,255,0.7)', borderRadius: 8,
        cursor: 'pointer',
      }} onClick={() => router.push('/upgrade')}>
        <span style={{ fontSize: 14 }}>🔒</span>
      </div>
    </div>
  );

  return (
    <div style={{ background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, overflow: 'hidden' }}>
      {/* Blurred preview of children */}
      <div style={{ filter: 'blur(4px)', opacity: 0.35, pointerEvents: 'none', userSelect: 'none', maxHeight: 200, overflow: 'hidden' }}>
        {children}
      </div>

      {/* Paywall overlay */}
      <div style={{ padding: '28px 24px', textAlign: 'center', borderTop: '1px solid #f0f4ff', background: 'linear-gradient(180deg, rgba(240,244,255,0) 0%, #f0f4ff 100%)' }}>
        <div style={{ width: 48, height: 48, background: 'linear-gradient(135deg, #1a56db, #3b82f6)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', fontSize: 22 }}>
          🔒
        </div>
        <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{feature}</h3>
        <p style={{ margin: '0 0 4px', fontSize: 13, color: '#475569' }}>{description}</p>
        <p style={{ margin: '0 0 18px', fontSize: 12, color: '#94a3b8' }}>
          Available on <strong style={{ color: '#1a56db' }}>{requiredPlan}</strong> plan and above
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={() => router.push('/upgrade')}
            style={{ background: 'linear-gradient(135deg, #1a56db, #3b82f6)', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 22px', fontSize: 13, fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 10px rgba(26,86,219,0.28)' }}>
            Upgrade to {requiredPlan} →
          </button>
          <button onClick={() => router.push('/upgrade')}
            style={{ background: '#f0f4ff', border: '1px solid #c7d7fd', borderRadius: 10, padding: '10px 18px', fontSize: 13, fontWeight: 600, color: '#1a56db', cursor: 'pointer' }}>
            View plans
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Inline lock button — replaces a button when feature is locked ────────────
export function LockedButton({ label, requiredPlan = 'Pro', size = 'normal' }: {
  label: string; requiredPlan?: string; size?: 'normal' | 'small';
}) {
  const router = useRouter();
  const isSmall = size === 'small';
  return (
    <button
      onClick={() => router.push('/upgrade')}
      title={`Upgrade to ${requiredPlan} to use ${label}`}
      style={{
        display: 'flex', alignItems: 'center', gap: 6,
        background: '#f1f5f9', border: '1px solid #e2e8f0',
        borderRadius: isSmall ? 8 : 9,
        padding: isSmall ? '5px 10px' : '8px 16px',
        fontSize: isSmall ? 11 : 13, fontWeight: 600,
        color: '#94a3b8', cursor: 'pointer',
        transition: 'all 0.12s',
      }}
      onMouseEnter={e => { const el = e.currentTarget; el.style.background = '#dbeafe'; el.style.color = '#1a56db'; el.style.borderColor = '#bfdbfe'; }}
      onMouseLeave={e => { const el = e.currentTarget; el.style.background = '#f1f5f9'; el.style.color = '#94a3b8'; el.style.borderColor = '#e2e8f0'; }}
    >
      🔒 {label}
      <span style={{ fontSize: isSmall ? 9 : 10, background: '#e0e7ff', color: '#1a56db', padding: '1px 5px', borderRadius: 5, fontWeight: 700 }}>{requiredPlan}</span>
    </button>
  );
}
