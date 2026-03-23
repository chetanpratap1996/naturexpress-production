'use client';

import { useEffect, useState } from 'react';

interface Props {
  label:       string;    // e.g. 'Farmers'
  used:        number;
  max:         number;
  unit?:       string;    // e.g. 'farmers', 'shipments'
  compact?:    boolean;   // smaller variant for sidebar
  style?:      React.CSSProperties;
}

export default function UsageMeter({
  label,
  used,
  max,
  unit,
  compact = false,
  style,
}: Props) {
  const [animated, setAnimated] = useState(false);

  // Trigger fill animation after mount
  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 60);
    return () => clearTimeout(t);
  }, []);

  const pct       = max > 0 ? Math.min(Math.round((used / max) * 100), 100) : 0;
  const nearLimit = pct >= 80 && pct < 100;
  const atLimit   = used >= max;

  const trackColor  = '#f1f5f9';
  const fillColor   = atLimit   ? '#ef4444'
                    : nearLimit ? '#f59e0b'
                    :             '#1a56db';
  const textColor   = atLimit   ? '#b91c1c'
                    : nearLimit ? '#92400e'
                    :             '#374151';
  const labelColor  = atLimit   ? '#ef4444'
                    : nearLimit ? '#d97706'
                    :             '#64748b';

  if (compact) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, ...style }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>{label}</span>
          <span style={{ fontSize: 11, color: labelColor, fontWeight: 700 }}>
            {used}/{max}
          </span>
        </div>
        <div style={{ height: 5, background: trackColor, borderRadius: 99, overflow: 'hidden' }}>
          <div
            style={{
              height:     '100%',
              width:      animated ? `${pct}%` : '0%',
              background: fillColor,
              borderRadius: 99,
              transition: 'width 0.8s cubic-bezier(0.25,1,0.5,1)',
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        background:   '#fff',
        border:       `1px solid ${atLimit ? '#fecaca' : nearLimit ? '#fde68a' : '#e2e8f0'}`,
        borderRadius: 14,
        padding:      '14px 18px',
        ...style,
      }}
    >
      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{label}</p>
          {unit && (
            <p style={{ margin: 0, fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
              {unit}
            </p>
          )}
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: 20, fontWeight: 800, color: fillColor, lineHeight: 1 }}>
            {used}
          </span>
          <span style={{ fontSize: 13, color: '#94a3b8', marginLeft: 2 }}>
            /{max}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: 8, background: trackColor, borderRadius: 99, overflow: 'hidden', marginBottom: 7 }}>
        <div
          style={{
            height:       '100%',
            width:        animated ? `${pct}%` : '0%',
            background:   atLimit
              ? 'linear-gradient(90deg,#ef4444,#dc2626)'
              : nearLimit
              ? 'linear-gradient(90deg,#f59e0b,#d97706)'
              : 'linear-gradient(90deg,#1a56db,#3b82f6)',
            borderRadius: 99,
            transition:   'width 0.85s cubic-bezier(0.25,1,0.5,1)',
          }}
        />
      </div>

      {/* Status text */}
      <p style={{ margin: 0, fontSize: 11, color: textColor }}>
        {atLimit ? (
          <span style={{ fontWeight: 700 }}>Limit reached — upgrade to add more</span>
        ) : nearLimit ? (
          <span>{max - used} remaining · <span style={{ fontWeight: 700 }}>approaching limit</span></span>
        ) : (
          <span>{max - used} of {max} remaining · {pct}% used</span>
        )}
      </p>
    </div>
  );
}

// ─── UsageMeterGroup ──────────────────────────────────────────────────────────
// Renders multiple meters in a grid. Used on the dashboard.
//
// Usage:
//   <UsageMeterGroup meters={[
//     { label: 'Shipments', used: 2, max: 3,  unit: 'active shipments' },
//     { label: 'Farmers',   used: 41, max: 50, unit: 'farmers registered' },
//   ]} />
// ─────────────────────────────────────────────────────────────────────────────
export function UsageMeterGroup({
  meters,
  columns = 2,
  style,
}: {
  meters:   { label: string; used: number; max: number; unit?: string }[];
  columns?: number;
  style?:   React.CSSProperties;
}) {
  return (
    <div
      style={{
        display:             'grid',
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gap:                 12,
        ...style,
      }}
    >
      {meters.map((m, i) => (
        <UsageMeter key={i} {...m} />
      ))}
    </div>
  );
}
