'use client';

interface Props {
  label: string;
  used: number;
  max: number;
  color?: string;
  loading?: boolean;
}

/**
 * Horizontal usage bar with label, used/max counter, and color warnings.
 * Animates bar width on mount via CSS transition.
 */
export default function UsageMeter({ label, used, max, color = '#1a56db', loading = false }: Props) {
  const pct    = max > 0 ? Math.min(Math.round((used / max) * 100), 100) : 0;
  const near   = pct >= 80 && pct < 100;
  const at     = used >= max;
  const barCol = at ? '#ef4444' : near ? '#f59e0b' : color;
  const barBg  = at ? 'linear-gradient(90deg,#ef4444,#f87171)' : near ? 'linear-gradient(90deg,#f59e0b,#fbbf24)' : `linear-gradient(90deg,${color},#60a5fa)`;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 7 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{label}</span>
        <span style={{ fontSize: 12, fontWeight: 800, color: barCol, fontVariantNumeric: 'tabular-nums' }}>
          {loading ? '…' : used.toLocaleString('en-IN')}
          <span style={{ fontWeight: 400, color: '#94a3b8', fontSize: 11 }}>/{max === 999 || max === 9999 ? '∞' : max}</span>
        </span>
      </div>
      <div style={{ height: 6, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: loading ? '0%' : `${pct}%`,
          background: barBg,
          borderRadius: 99,
          transition: 'width 0.9s cubic-bezier(0.25,1,0.5,1)',
        }} />
      </div>
      <div style={{ marginTop: 4, minHeight: 14 }}>
        {at   && <p style={{ margin: 0, fontSize: 10, color: '#ef4444', fontWeight: 700 }}>Limit reached — upgrade to continue</p>}
        {near && !at && <p style={{ margin: 0, fontSize: 10, color: '#d97706', fontWeight: 600 }}>{max - used} remaining</p>}
      </div>
    </div>
  );
}
