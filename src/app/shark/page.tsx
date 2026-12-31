'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Package,
  Leaf,
  GlobeHemisphereEast,
  TrendUp,
  CaretRight,
  MapPin,
  ShieldCheck,
  Clock,
} from '@phosphor-icons/react';
import {
  SHARK_BRAND,
  SHARK_PLOTS,
  SHARK_SHIPMENTS,
  SHARK_VERTICAL_META,
  SHARK_MONTHLY_VOLUME,
} from '@/lib/demoTenants/shark';

const P = SHARK_BRAND.primary;
const A = SHARK_BRAND.accent;

function DonutChart({ compliant, risk, pending, total }: { compliant: number; risk: number; pending: number; total: number }) {
  const score = total > 0 ? Math.round((compliant / total) * 100) : 0;
  const circ = 2 * Math.PI * 44;
  const segs = [
    { val: compliant, color: A },
    { val: risk, color: '#f59e0b' },
    { val: pending, color: '#94a3b8' },
  ];
  let off = 0;
  return (
    <div style={{ position: 'relative', width: 128, height: 128, flexShrink: 0 }}>
      <svg width="128" height="128" viewBox="0 0 110 110" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="55" cy="55" r="44" fill="none" stroke="#edf2f7" strokeWidth="10" />
        {segs.map((s, i) => {
          const len = total > 0 ? (s.val / total) * circ : 0;
          const el = (
            <circle
              key={i}
              cx="55"
              cy="55"
              r="44"
              fill="none"
              stroke={s.color}
              strokeWidth="10"
              strokeDasharray={`${len} ${circ - len}`}
              strokeDashoffset={-off}
            />
          );
          off += len;
          return el;
        })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 22, fontWeight: 800, color: P, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{score}%</span>
        <span style={{ fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em', marginTop: 3 }}>clear</span>
      </div>
    </div>
  );
}

function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const [hov, setHov] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 84, padding: '0 2px' }}>
      {data.map((d, i) => {
        const h = Math.max((d.value / max) * 62, d.value > 0 ? 10 : 2);
        const isHov = hov === i;
        return (
          <div
            key={d.label}
            style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, height: '100%', justifyContent: 'flex-end', position: 'relative' }}
            onMouseEnter={() => setHov(i)}
            onMouseLeave={() => setHov(null)}
          >
            {isHov && (
              <div style={{ position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)', marginBottom: 4, background: P, color: '#fff', fontSize: 10, fontWeight: 600, padding: '3px 7px', borderRadius: 6, whiteSpace: 'nowrap', zIndex: 10 }}>
                {d.value} batch{d.value !== 1 ? 'es' : ''}
              </div>
            )}
            <div style={{ width: '100%', borderRadius: '4px 4px 0 0', background: isHov ? A : P, height: `${h}px`, transition: 'all 0.15s' }} />
            <span style={{ fontSize: 9.5, color: isHov ? A : '#64748b', fontWeight: isHov ? 700 : 500 }}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  ready: { bg: '#dcfce7', color: '#15803d', label: 'Ready' },
  review: { bg: '#ffedd5', color: '#c2410c', label: 'Review' },
  draft: { bg: '#dbeafe', color: '#1d4ed8', label: 'Pending SAR' },
};

export default function SharkDashboardPage() {
  const router = useRouter();

  const totalPlots = SHARK_PLOTS.length;
  const compliantPlots = SHARK_PLOTS.filter((p) => p.satellite_status === 'compliant').length;
  const riskPlots = SHARK_PLOTS.filter((p) => p.satellite_status === 'risk').length;
  const pendingPlots = SHARK_PLOTS.filter((p) => p.satellite_status === 'pending').length;
  const totalAreaHa = SHARK_PLOTS.reduce((sum, p) => sum + p.land_area_hectares, 0);
  const totalMassTonnes = SHARK_SHIPMENTS.reduce((sum, s) => sum + s.net_mass_kg, 0) / 1000;

  return (
    <div style={{ padding: '24px clamp(16px, 3vw, 32px) 36px', maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: A, background: SHARK_BRAND.accentTint, border: `1px solid ${SHARK_BRAND.accentBorder}`, padding: '3px 10px', borderRadius: 99, marginBottom: 8 }}>
            <ShieldCheck size={13} weight="duotone" />
            Interactive Preview · Sample Data
          </div>
          <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 3.2vw, 28px)', fontWeight: 800, color: P, letterSpacing: '-0.02em' }}>
            {SHARK_BRAND.name}
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: '#526273' }}>
            EUDR traceability &amp; Dec 31, 2020 baseline monitoring across Soy, Wood, Rubber, Coffee &amp; West Africa Cocoa.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => router.push('/shark/farmers')}
            style={{ padding: '9px 14px', borderRadius: 9, border: `1px solid #cbd5e1`, background: '#fff', color: P, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <MapPin size={15} weight="duotone" color={A} />
            Open Satellite Map
          </button>
          <button
            type="button"
            onClick={() => router.push('/shark/shipments')}
            style={{ padding: '9px 15px', borderRadius: 9, border: 'none', background: P, color: '#fff', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            View All Shipments
            <CaretRight size={13} weight="bold" />
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="nx-grid-4">
        {[
          {
            label: 'Active Consignments',
            value: String(SHARK_SHIPMENTS.length),
            sub: `${totalMassTonnes.toFixed(1)} MT EU-bound volume`,
            icon: <Package size={20} weight="duotone" color={A} />,
            href: '/shark/shipments',
          },
          {
            label: 'Verified Plots',
            value: `${compliantPlots}/${totalPlots}`,
            sub: 'Dec 31, 2020 baseline clear',
            icon: <Leaf size={20} weight="duotone" color={A} />,
            href: '/shark/farmers',
          },
          {
            label: 'Mapped Area',
            value: `${totalAreaHa.toFixed(1)} ha`,
            sub: '100% closed WGS 84 polygons',
            icon: <GlobeHemisphereEast size={20} weight="duotone" color={P} />,
            href: '/shark/farmers',
          },
          {
            label: 'Passports Ready',
            value: `${SHARK_SHIPMENTS.filter((s) => s.status === 'ready').length}/${SHARK_SHIPMENTS.length}`,
            sub: '2 open audit review items',
            icon: <TrendUp size={20} weight="duotone" color={P} />,
            href: '/shark/passport/shk-ship-soy',
          },
        ].map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => router.push(kpi.href)}
            style={{
              textAlign: 'left',
              background: '#fff',
              border: '1px solid #dde5ee',
              borderRadius: 14,
              padding: '16px 18px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              boxShadow: '0 1px 3px rgba(11,37,69,0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b' }}>{kpi.label}</span>
              <span style={{ width: 34, height: 34, borderRadius: 9, background: SHARK_BRAND.accentTint, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {kpi.icon}
              </span>
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: P, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}>
              {kpi.value}
            </div>
            <div style={{ fontSize: 11, color: '#64748b' }}>{kpi.sub}</div>
          </button>
        ))}
      </div>

      {/* Charts Row */}
      <div className="nx-grid-2">
        <div style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          <DonutChart compliant={compliantPlots} risk={riskPlots} pending={pendingPlots} total={totalPlots} />
          <div style={{ flex: 1, minWidth: 160 }}>
            <h2 style={{ margin: '0 0 6px', fontSize: 14.5, fontWeight: 800, color: P }}>Dec 31, 2020 Baseline Coverage</h2>
            <p style={{ margin: '0 0 12px', fontSize: 12, color: '#64748b', lineHeight: 1.45 }}>
              Illustrative Sentinel-2 optical + Sentinel-1 SAR screening across all 5 Shark verticals.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#475569' }}>● No change detected</span>
                <strong style={{ color: A, fontVariantNumeric: 'tabular-nums' }}>{compliantPlots} plots</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#475569' }}>● Manual review</span>
                <strong style={{ color: '#c2410c', fontVariantNumeric: 'tabular-nums' }}>{riskPlots} plot</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#475569' }}>● Pending cloud-free SAR</span>
                <strong style={{ color: '#475569', fontVariantNumeric: 'tabular-nums' }}>{pendingPlots} plot</strong>
              </div>
            </div>
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h2 style={{ margin: '0 0 4px', fontSize: 14.5, fontWeight: 800, color: P }}>Passport Volume (Last 6 Months)</h2>
            <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>Illustrative consignment cadence prepared for EU operators.</p>
          </div>
          <BarChart data={SHARK_MONTHLY_VOLUME} />
        </div>
      </div>

      {/* Shipments Table */}
      <section style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: P }}>Shipments &amp; EU Compliance Passports</h2>
            <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#64748b' }}>Click any shipment row to open the full white-labeled EU Buyer Compliance Passport.</p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/shark/shipments')}
            style={{ background: 'transparent', border: 'none', color: A, fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            All shipments <CaretRight size={12} weight="bold" />
          </button>
        </div>

        <div className="nx-desktop-only" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: 11 }}>
                <th style={{ padding: '10px 20px' }}>Reference</th>
                <th style={{ padding: '10px 14px' }}>Vertical &amp; Origin</th>
                <th style={{ padding: '10px 14px' }}>HS Code</th>
                <th style={{ padding: '10px 14px' }}>EU Buyer</th>
                <th style={{ padding: '10px 14px' }}>Mass</th>
                <th style={{ padding: '10px 14px' }}>Status</th>
                <th style={{ padding: '10px 20px', textAlign: 'right' }}>Passport</th>
              </tr>
            </thead>
            <tbody>
              {SHARK_SHIPMENTS.map((s) => {
                const vm = SHARK_VERTICAL_META[s.vertical];
                const st = STATUS_STYLE[s.status];
                return (
                  <tr
                    key={s.id}
                    onClick={() => router.push(`/shark/passport/${s.id}`)}
                    style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '12px 20px', fontWeight: 700, color: P, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 11.5 }}>
                      {s.reference_number}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ display: 'inline-block', fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText, marginBottom: 2 }}>
                        {vm.label}
                      </span>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{s.origin_region}</div>
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 11.5, color: '#334155' }}>
                      {s.hs_code}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#334155' }}>
                      <div style={{ fontWeight: 600 }}>{s.buyer_name}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>Destination: {s.buyer_country}</div>
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: P, fontVariantNumeric: 'tabular-nums' }}>
                      {(s.net_mass_kg / 1000).toFixed(1)} MT
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: st.bg, color: st.color }}>
                        {st.label}
                      </span>
                    </td>
                    <td style={{ padding: '12px 20px', textAlign: 'right' }}>
                      <span style={{ color: A, fontWeight: 700, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        Open <CaretRight size={12} weight="bold" />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="nx-mobile-only" style={{ padding: 12 }}>
          {SHARK_SHIPMENTS.map((s) => {
            const vm = SHARK_VERTICAL_META[s.vertical];
            const st = STATUS_STYLE[s.status];
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => router.push(`/shark/passport/${s.id}`)}
                style={{ width: '100%', textAlign: 'left', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 12, cursor: 'pointer', marginBottom: 8 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: P, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>{s.reference_number}</span>
                  <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: st.bg, color: st.color }}>{st.label}</span>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{vm.label} · {s.origin_region}</div>
                <div style={{ fontSize: 11.5, color: '#64748b', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span>{s.buyer_name} ({s.buyer_country})</span>
                  <strong style={{ color: A }}>{(s.net_mass_kg / 1000).toFixed(1)} MT</strong>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Plot Spotlight */}
      <section style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 800, color: P }}>Sample Plots by Region</h2>
          <button
            type="button"
            onClick={() => router.push('/shark/farmers')}
            style={{ background: 'transparent', border: 'none', color: A, fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            Inspect on Leaflet map <CaretRight size={12} weight="bold" />
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(210px, 100%), 1fr))', gap: 10 }}>
          {(['soy', 'wood', 'rubber', 'coffee', 'cocoa'] as const).map((vid) => {
            const plot = SHARK_PLOTS.find((p) => p.vertical === vid)!;
            const vm = SHARK_VERTICAL_META[vid];
            return (
              <button
                key={vid}
                type="button"
                onClick={() => router.push(`/shark/farmers?plot=${plot.id}`)}
                style={{ textAlign: 'left', padding: '12px 13px', borderRadius: 12, border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 }}
              >
                <span style={{ alignSelf: 'flex-start', fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText }}>
                  {vm.short}
                </span>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: P }}>{vm.region}</div>
                <div style={{ fontSize: 10.5, color: '#64748b', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontVariantNumeric: 'tabular-nums' }}>
                  {plot.gps_latitude.toFixed(4)}, {plot.gps_longitude.toFixed(4)}
                </div>
                <div style={{ fontSize: 10.5, color: '#475569', display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  <Clock size={11} weight="duotone" color={A} />
                  Baseline: Dec 31, 2020
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
