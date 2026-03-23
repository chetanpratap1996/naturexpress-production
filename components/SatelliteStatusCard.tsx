'use client';

import AnimatedNumber from './AnimatedNumber';

// ─── Types (must match what farmers/page.tsx passes) ─────────────────────────
interface ShipmentFarmer {
  id:                  string;
  farmer_name:         string;
  satellite_status:    'pending' | 'compliant' | 'risk' | 'failed';
  satellite_checked_at?: string | null;
  deforestation_detected: boolean;
  gps_latitude:        number;
  gps_longitude:       number;
  land_area_hectares:  number;
}

interface Props {
  farmers:        ShipmentFarmer[];
  loading:        boolean;
  lastUpdate:     string | null;
  onRunChecks:    () => void;
  runningChecks:  boolean;
}

// ─── Stat tile ────────────────────────────────────────────────────────────────
function StatTile({
  label, count, color, bg, dot, delay = 0,
}: {
  label: string; count: number; color: string; bg: string; dot: string; delay?: number;
}) {
  return (
    <div
      style={{
        background:      bg,
        borderRadius:    12,
        padding:         '12px 14px',
        display:         'flex',
        alignItems:      'center',
        gap:             10,
        animation:       'nx-slideUp 0.28s ease both',
        animationDelay:  `${delay}s`,
      }}
    >
      <div
        style={{
          width:        8,
          height:       8,
          borderRadius: '50%',
          background:   dot,
          flexShrink:   0,
        }}
      />
      <AnimatedNumber
        value={count}
        style={{ fontSize: 22, fontWeight: 800, color, lineHeight: 1 }}
      />
      <span style={{ fontSize: 11, color, fontWeight: 600, lineHeight: 1.3 }}>{label}</span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function SatelliteStatusCard({
  farmers,
  loading,
  lastUpdate,
  onRunChecks,
  runningChecks,
}: Props) {
  const total     = farmers.length;
  const compliant = farmers.filter(f => f.satellite_status === 'compliant').length;
  const atRisk    = farmers.filter(f => f.satellite_status === 'risk').length;
  const pending   = farmers.filter(f => f.satellite_status === 'pending').length;
  const failed    = farmers.filter(f => f.satellite_status === 'failed').length;
  const checked   = compliant + atRisk + failed;
  const pct       = total > 0 ? Math.round((compliant / total) * 100) : 0;

  const pctColor  = pct === 100 ? '#16a34a' : pct >= 80 ? '#1a56db' : '#f97316';
  const hasPending = pending > 0;

  // Format last-updated timestamp
  const lastUpdatedLabel = lastUpdate
    ? new Date(lastUpdate).toLocaleString('en-IN', {
        day:    'numeric',
        month:  'short',
        hour:   '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div
      style={{
        background:   '#fff',
        border:       '1px solid #e2e8f0',
        borderRadius: 16,
        overflow:     'hidden',
        animation:    'nx-fadeIn 0.25s ease both',
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          padding:      '14px 18px',
          borderBottom: '1px solid #f1f5f9',
          display:      'flex',
          alignItems:   'center',
          gap:          10,
        }}
      >
        {/* Satellite icon */}
        <div
          style={{
            width:           36,
            height:          36,
            background:      'linear-gradient(135deg,#1a56db,#3b82f6)',
            borderRadius:    10,
            display:         'flex',
            alignItems:      'center',
            justifyContent:  'center',
            flexShrink:      0,
            boxShadow:       '0 2px 10px rgba(26,86,219,0.25)',
          }}
        >
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/>
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
            Satellite Analysis
          </p>
          <p style={{ margin: 0, fontSize: 11, color: '#94a3b8', marginTop: 1 }}>
            {loading ? 'Loading…' : lastUpdatedLabel ? `Updated ${lastUpdatedLabel}` : 'No checks run yet'}
          </p>
        </div>
        {/* Live indicator when pending > 0 */}
        {hasPending && !loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
            <div style={{ position: 'relative', width: 10, height: 10 }}>
              <div
                style={{
                  position:     'absolute',
                  inset:        0,
                  borderRadius: '50%',
                  background:   '#3b82f6',
                  animation:    'nx-ping 1.4s cubic-bezier(0,0,0.2,1) infinite',
                }}
              />
              <div
                style={{
                  position:     'absolute',
                  inset:        '2px',
                  borderRadius: '50%',
                  background:   '#1a56db',
                }}
              />
            </div>
            <span style={{ fontSize: 10, color: '#1a56db', fontWeight: 700 }}>LIVE</span>
          </div>
        )}
      </div>

      {/* ── Stat tiles ── */}
      {loading ? (
        <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[1, 2, 3, 4].map(i => (
            <div
              key={i}
              style={{
                height:          44,
                borderRadius:    10,
                background:      '#f1f5f9',
                animation:       'nx-shimmer 1.6s ease-in-out infinite',
                animationDelay:  `${i * 0.08}s`,
              }}
            />
          ))}
        </div>
      ) : total === 0 ? (
        <div style={{ padding: '24px 18px', textAlign: 'center' }}>
          <div style={{ width: 44, height: 44, background: '#f1f5f9', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', color: '#94a3b8' }}>
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/>
            </svg>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>
            Add farmers to run satellite deforestation checks
          </p>
        </div>
      ) : (
        <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <StatTile label="Compliant" count={compliant} color="#15803d" bg="#f0fdf4" dot="#22c55e" delay={0.05} />
            <StatTile label="At Risk"   count={atRisk}    color="#c2410c" bg="#fff7ed" dot="#f97316" delay={0.10} />
            <StatTile label="Pending"   count={pending}   color="#475569" bg="#f1f5f9" dot="#94a3b8" delay={0.15} />
            <StatTile label="Failed"    count={failed}    color="#b91c1c" bg="#fef2f2" dot="#ef4444" delay={0.20} />
          </div>

          {/* Compliance % bar */}
          {checked > 0 && (
            <div
              style={{
                background:   '#f8faff',
                border:       '1px solid #e8eeff',
                borderRadius: 12,
                padding:      '12px 14px',
                marginTop:    2,
                animation:    'nx-slideUp 0.28s ease both',
                animationDelay: '0.25s',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                  Compliance rate
                </span>
                <span style={{ fontSize: 14, fontWeight: 800, color: pctColor }}>
                  <AnimatedNumber value={pct} suffix="%" />
                </span>
              </div>
              <div style={{ height: 7, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                <div
                  style={{
                    height:       '100%',
                    width:        `${pct}%`,
                    background:   pct === 100
                      ? 'linear-gradient(90deg,#16a34a,#22c55e)'
                      : pct >= 80
                      ? 'linear-gradient(90deg,#1a56db,#3b82f6)'
                      : 'linear-gradient(90deg,#f97316,#fb923c)',
                    borderRadius: 99,
                    transition:   'width 0.85s cubic-bezier(0.25,1,0.5,1)',
                  }}
                />
              </div>
              <p style={{ margin: '7px 0 0', fontSize: 11, color: '#64748b' }}>
                {checked} of {total} farms checked
                {pending > 0 && (
                  <span style={{ color: '#1a56db', marginLeft: 4 }}>
                    · {pending} pending
                  </span>
                )}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── Run checks button ── */}
      <div style={{ padding: '0 18px 16px' }}>
        <button
          onClick={onRunChecks}
          disabled={runningChecks || loading || total === 0}
          style={{
            width:        '100%',
            display:      'flex',
            alignItems:   'center',
            justifyContent: 'center',
            gap:          8,
            padding:      '11px 16px',
            background:   runningChecks
              ? '#f1f5f9'
              : total === 0
              ? '#f8fafc'
              : 'linear-gradient(135deg,#1a56db,#3b82f6)',
            color:        runningChecks || total === 0 ? '#94a3b8' : '#fff',
            border:       runningChecks || total === 0 ? '1px solid #e2e8f0' : 'none',
            borderRadius: 11,
            fontSize:     13,
            fontWeight:   700,
            cursor:       runningChecks || total === 0 ? 'not-allowed' : 'pointer',
            fontFamily:   'inherit',
            boxShadow:    runningChecks || total === 0 ? 'none' : '0 2px 12px rgba(26,86,219,0.28)',
            transition:   'all 0.15s',
          }}
        >
          {runningChecks ? (
            <>
              <div
                style={{
                  width:        14,
                  height:       14,
                  border:       '2px solid #e2e8f0',
                  borderTopColor: '#1a56db',
                  borderRadius: '50%',
                  animation:    'nx-spin 0.7s linear infinite',
                }}
              />
              Running checks…
            </>
          ) : (
            <>
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="3"/>
                <path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/>
              </svg>
              {hasPending ? `Run checks (${pending} pending)` : 'Re-run all checks'}
            </>
          )}
        </button>
      </div>

      {/* Pending warning strip */}
      {hasPending && !runningChecks && (
        <div
          style={{
            margin:       '0 18px 16px',
            padding:      '9px 13px',
            background:   '#eff6ff',
            border:       '1px solid #bfdbfe',
            borderRadius: 10,
            display:      'flex',
            alignItems:   'center',
            gap:          8,
            animation:    'nx-pulse 1.8s ease-in-out infinite',
          }}
        >
          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#1a56db" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <p style={{ margin: 0, fontSize: 11, color: '#1d4ed8', fontWeight: 600, lineHeight: 1.4 }}>
            {pending} farm{pending !== 1 ? 's' : ''} awaiting satellite verification
          </p>
        </div>
      )}
    </div>
  );
}
