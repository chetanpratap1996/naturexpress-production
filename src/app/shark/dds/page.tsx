'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, CaretRight, ShieldCheck, Warning, Clock } from '@phosphor-icons/react';
import {
  SHARK_BRAND,
  SHARK_DDS_RECORDS,
  SHARK_VERTICAL_META,
  type SharkDdsRecord,
} from '@/lib/demoTenants/shark';

const P = SHARK_BRAND.primary;
const A = SHARK_BRAND.accent;

const STATUS_CFG: Record<SharkDdsRecord['status'], { bg: string; color: string; label: string }> = {
  ready_for_traces: { bg: '#dcfce7', color: '#15803d', label: 'Ready for TRACES NT' },
  review_required: { bg: '#ffedd5', color: '#c2410c', label: 'Review Required' },
  awaiting_sar: { bg: '#dbeafe', color: '#1d4ed8', label: 'Awaiting SAR Pass' },
};

export default function SharkDdsPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<'all' | SharkDdsRecord['status']>('all');

  const rows = useMemo(() => {
    if (filter === 'all') return SHARK_DDS_RECORDS;
    return SHARK_DDS_RECORDS.filter((r) => r.status === filter);
  }, [filter]);

  const readyCount = SHARK_DDS_RECORDS.filter((r) => r.status === 'ready_for_traces').length;
  const reviewCount = SHARK_DDS_RECORDS.filter((r) => r.status === 'review_required').length;
  const sarCount = SHARK_DDS_RECORDS.filter((r) => r.status === 'awaiting_sar').length;

  return (
    <div style={{ padding: '24px clamp(16px, 3vw, 32px) 36px', maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: A, marginBottom: 4 }}>
          <FileText size={14} weight="duotone" />
          EU Regulation 2023/1115 · TRACES NT Readiness
        </div>
        <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 3vw, 26px)', fontWeight: 800, color: P, letterSpacing: '-0.02em' }}>
          Due Diligence Statements (DDS)
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#526273' }}>
          Monitor TRACES NT filing readiness, GeoJSON payload validity, and risk tiers across all sample batches.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="nx-grid-3">
        {[
          { label: 'Ready for TRACES NT', val: String(readyCount), icon: <ShieldCheck size={18} weight="duotone" color="#15803d" />, sub: 'All 6 EUDR gates pass' },
          { label: 'Review Required', val: String(reviewCount), icon: <Warning size={18} weight="duotone" color="#c2410c" />, sub: 'Auditor sign-off open' },
          { label: 'Awaiting SAR Pass', val: String(sarCount), icon: <Clock size={18} weight="duotone" color="#1d4ed8" />, sub: 'Cloud-cover re-check queued' },
        ].map((k) => (
          <div key={k.label} style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 14, padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b' }}>{k.label}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: P, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>{k.val}</div>
              <div style={{ fontSize: 11, color: '#64748b' }}>{k.sub}</div>
            </div>
            <span style={{ width: 38, height: 38, borderRadius: 10, background: '#f4f7fa', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{k.icon}</span>
          </div>
        ))}
      </div>

      {/* Filter pills */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {[
          { id: 'all' as const, label: `All (${SHARK_DDS_RECORDS.length})` },
          { id: 'ready_for_traces' as const, label: 'Ready' },
          { id: 'review_required' as const, label: 'Review Open' },
          { id: 'awaiting_sar' as const, label: 'Awaiting SAR' },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            style={{
              padding: '6px 12px',
              borderRadius: 99,
              border: `1px solid ${filter === pill.id ? P : '#d5dfe8'}`,
              background: filter === pill.id ? P : '#fff',
              color: filter === pill.id ? '#fff' : '#475569',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Desktop table */}
      <div className="nx-desktop-only" style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: 11 }}>
                <th style={{ padding: '11px 18px' }}>DDS Reference</th>
                <th style={{ padding: '11px 14px' }}>Vertical &amp; HS</th>
                <th style={{ padding: '11px 14px' }}>Origin &amp; Risk Tier</th>
                <th style={{ padding: '11px 14px' }}>EU Operator</th>
                <th style={{ padding: '11px 14px' }}>Readiness</th>
                <th style={{ padding: '11px 14px' }}>Status</th>
                <th style={{ padding: '11px 18px', textAlign: 'right' }}>Evidence</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const vm = SHARK_VERTICAL_META[r.vertical];
                const st = STATUS_CFG[r.status];
                return (
                  <tr key={r.id} onClick={() => router.push(`/shark/passport/${r.shipmentId}`)} style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}>
                    <td style={{ padding: '12px 18px' }}>
                      <div style={{ fontWeight: 700, color: P, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 11.5 }}>{r.ddsReference}</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>Updated {r.updatedAt} · {r.geojsonKb} KB GeoJSON</div>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText }}>{vm.short}</span>
                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>HS {r.hsCode}</div>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{r.originCountry}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{r.riskTier}</div>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#334155' }}>
                      <div style={{ fontWeight: 600 }}>{r.buyerName}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{r.buyerCountry} · {(r.netMassKg / 1000).toFixed(1)} MT</div>
                    </td>
                    <td style={{ padding: '12px 14px', minWidth: 110 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 800, color: P, marginBottom: 4, fontVariantNumeric: 'tabular-nums' }}>{r.readinessPct}%</div>
                      <div style={{ height: 6, borderRadius: 99, background: '#e2e8f0', overflow: 'hidden' }}>
                        <div style={{ width: `${r.readinessPct}%`, height: '100%', background: r.readinessPct === 100 ? A : '#d97706', borderRadius: 99 }} />
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: st.bg, color: st.color, whiteSpace: 'nowrap' }}>{st.label}</span>
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                      <span style={{ color: A, fontWeight: 700, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        Passport <CaretRight size={12} weight="bold" />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="nx-mobile-only">
        {rows.map((r) => {
          const vm = SHARK_VERTICAL_META[r.vertical];
          const st = STATUS_CFG[r.status];
          return (
            <button key={r.id} type="button" onClick={() => router.push(`/shark/passport/${r.shipmentId}`)} style={{ width: '100%', textAlign: 'left', background: '#fff', border: '1px solid #dde5ee', borderRadius: 14, padding: 14, cursor: 'pointer', marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ fontWeight: 800, color: P, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12 }}>{r.ddsReference}</span>
                <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: st.bg, color: st.color }}>{st.label}</span>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>{vm.label} · {r.originCountry}</div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>{r.buyerName} ({r.buyerCountry}) · {r.readinessPct}% ready</div>
              <div style={{ fontSize: 11, color: '#475569', marginTop: 6 }}>{r.notes}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
