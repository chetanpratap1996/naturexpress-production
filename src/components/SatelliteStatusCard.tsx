'use client';

import { FarmerStatus } from '@/hooks/useRealtimeSatellite';

interface SatelliteStatusCardProps {
  farmers: FarmerStatus[];
  loading: boolean;
  lastUpdate: Date | null;
  onRunChecks?: () => void;
  runningChecks?: boolean;
  compact?: boolean;
}

const statusConfig = {
  compliant: { bg: '#dcfce7', text: '#15803d', dot: '#22c55e', border: '#bbf7d0', label: 'Compliant', icon: '✓' },
  risk:      { bg: '#ffedd5', text: '#c2410c', dot: '#f97316', border: '#fed7aa', label: 'At Risk',   icon: '⚠' },
  failed:    { bg: '#fee2e2', text: '#b91c1c', dot: '#ef4444', border: '#fecaca', label: 'Failed',    icon: '✕' },
  pending:   { bg: '#f0f4ff', text: '#1d4ed8', dot: '#60a5fa', border: '#bfdbfe', label: 'Scanning…', icon: '○' },
};

function PulsingDot({ color }: { color: string }) {
  return (
    <span style={{ position: 'relative', display: 'inline-flex', width: 10, height: 10, flexShrink: 0 }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: color, opacity: 0.4, animation: 'nx-ping 1.2s cubic-bezier(0,0,0.2,1) infinite' }} />
      <span style={{ position: 'relative', width: 10, height: 10, borderRadius: '50%', background: color, display: 'inline-flex' }} />
    </span>
  );
}

function SatelliteIcon({ scanning }: { scanning: boolean }) {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
      style={{ animation: scanning ? 'nx-spin 2s linear infinite' : 'none' }}>
      <circle cx="12" cy="12" r="3"/>
      <path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4M3.5 3.5a13 13 0 0 0 0 17M20.5 3.5a13 13 0 0 1 0 17"/>
    </svg>
  );
}

export default function SatelliteStatusCard({
  farmers, loading, lastUpdate, onRunChecks, runningChecks = false, compact = false
}: SatelliteStatusCardProps) {
  const total     = farmers.length;
  const compliant = farmers.filter(f => f.satellite_status === 'compliant').length;
  const atRisk    = farmers.filter(f => f.satellite_status === 'risk').length;
  const failed    = farmers.filter(f => f.satellite_status === 'failed').length;
  const pending   = farmers.filter(f => f.satellite_status === 'pending').length;
  const pct       = total > 0 ? Math.round((compliant / total) * 100) : 0;
  const scanning  = pending > 0 || runningChecks;

  if (loading) return (
    <div style={{ background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, padding: '18px 20px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[80, 60, 90].map(w => (
          <div key={w} style={{ height: 14, width: `${w}%`, background: 'linear-gradient(90deg,#f1f5f9 25%,#e4eaf4 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', borderRadius: 6, animation: 'nx-shimmer 1.4s ease infinite' }} />
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '14px 18px', borderBottom: '1px solid #f0f4ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: scanning ? 'linear-gradient(135deg, #f0f4ff, #e8eeff)' : '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ color: scanning ? '#1a56db' : '#64748b' }}>
            <SatelliteIcon scanning={scanning} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
              Satellite Verification
              {scanning && <span style={{ marginLeft: 8, fontSize: 11, color: '#1a56db', fontWeight: 500 }}>● Live</span>}
            </p>
            {lastUpdate && (
              <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>
                Updated {lastUpdate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
            )}
          </div>
        </div>
        {onRunChecks && pending > 0 && (
          <button onClick={onRunChecks} disabled={runningChecks}
            style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: runningChecks ? 'wait' : 'pointer' }}>
            {runningChecks
              ? <><div style={{ width: 11, height: 11, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /> Running…</>
              : <>🛰️ Run {pending} checks</>
            }
          </button>
        )}
      </div>

      <div style={{ padding: '14px 18px' }}>
        {total === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px 0', color: '#94a3b8', fontSize: 12 }}>
            No farmers added yet
          </div>
        ) : (
          <>
            {/* Score + progress */}
            {!compact && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#374151' }}>Compliance progress</span>
                  <span style={{ fontSize: 13, fontWeight: 800, color: pct === 100 ? '#15803d' : '#1a56db' }}>{pct}%</span>
                </div>
                <div style={{ height: 7, background: '#f0f4ff', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', borderRadius: 99, transition: 'width 0.8s ease',
                    width: `${pct}%`,
                    background: pct === 100 ? '#22c55e' : 'linear-gradient(90deg, #1a56db, #60a5fa)',
                  }} />
                </div>
              </div>
            )}

            {/* Status breakdown */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[
                { key: 'compliant', count: compliant },
                { key: 'risk',      count: atRisk },
                { key: 'pending',   count: pending },
                { key: 'failed',    count: failed },
              ].filter(row => row.count > 0 || !compact).map(row => {
                if (compact && row.count === 0) return null;
                const cfg = statusConfig[row.key as keyof typeof statusConfig];
                const isPending = row.key === 'pending';
                return (
                  <div key={row.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 10px', borderRadius: 8, background: cfg.bg, border: `1px solid ${cfg.border}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      {isPending && row.count > 0 ? <PulsingDot color={cfg.dot} /> : <div style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.dot }} />}
                      <span style={{ fontSize: 12, fontWeight: 600, color: cfg.text }}>{cfg.label}</span>
                      {isPending && row.count > 0 && (
                        <span style={{ fontSize: 10, color: cfg.text, opacity: 0.7, animation: 'nx-blink 1.5s ease infinite' }}>
                          analysing…
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: cfg.text }}>{row.count}</span>
                      <span style={{ fontSize: 10, color: cfg.text, opacity: 0.6 }}>
                        {total > 0 ? `${Math.round((row.count / total) * 100)}%` : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Deforestation alert */}
            {farmers.some(f => f.deforestation_detected) && !compact && (
              <div style={{ marginTop: 10, padding: '9px 12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 9, fontSize: 12, color: '#b91c1c', fontWeight: 500 }}>
                ⚠️ {farmers.filter(f => f.deforestation_detected).length} farmer(s) have deforestation detected — DDS filing blocked
              </div>
            )}
          </>
        )}
      </div>

      <style>{`
        @keyframes nx-ping    { 75%,100% { transform: scale(2); opacity: 0; } }
        @keyframes nx-spin    { to { transform: rotate(360deg); } }
        @keyframes nx-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        @keyframes nx-blink   { 0%,100% { opacity: 1 } 50% { opacity: 0.4 } }
      `}</style>
    </div>
  );
}
