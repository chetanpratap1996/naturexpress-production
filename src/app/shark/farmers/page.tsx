'use client';

import { useState, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { MapPin, Broadcast, FileText, X } from '@phosphor-icons/react';
import {
  SHARK_BRAND,
  SHARK_PLOTS,
  SHARK_VERTICAL_META,
  type SharkPlot,
  type SharkVerticalId,
} from '@/lib/demoTenants/shark';

const FarmerMap = dynamic(() => import('@/components/FarmerMap'), {
  ssr: false,
  loading: () => (
    <div style={{ height: 420, background: '#f4f7fa', borderRadius: 12, border: '1px solid #dde5ee', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 30, height: 30, border: `3px solid ${SHARK_BRAND.accentBorder}`, borderTopColor: SHARK_BRAND.accent, borderRadius: '50%', animation: 'nx-spin .7s linear infinite', margin: '0 auto 10px' }} />
        <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Loading Leaflet satellite map…</p>
      </div>
    </div>
  ),
});

const P = SHARK_BRAND.primary;
const A = SHARK_BRAND.accent;

const STATUS_BADGE: Record<string, { bg: string; color: string; label: string }> = {
  compliant: { bg: '#dcfce7', color: '#15803d', label: 'No Change (Dec 2020)' },
  risk: { bg: '#ffedd5', color: '#c2410c', label: 'Review Required' },
  pending: { bg: '#dbeafe', color: '#1d4ed8', label: 'Pending SAR Pass' },
};

function SharkFarmersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [vertical, setVertical] = useState<SharkVerticalId | 'all'>('all');
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(() => {
    const plotParam = searchParams.get('plot');
    return plotParam && SHARK_PLOTS.some((p) => p.id === plotParam) ? plotParam : null;
  });

  const filteredPlots = useMemo(() => {
    if (vertical === 'all') return SHARK_PLOTS;
    return SHARK_PLOTS.filter((p) => p.vertical === vertical);
  }, [vertical]);

  const selectedPlot: SharkPlot | null = useMemo(
    () => SHARK_PLOTS.find((p) => p.id === selectedPlotId) ?? null,
    [selectedPlotId]
  );

  return (
    <div style={{ padding: '24px clamp(16px, 3vw, 32px) 36px', maxWidth: 1240, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: A, marginBottom: 4 }}>
            <Broadcast size={14} weight="duotone" />
            Real Leaflet Map · Dec 31, 2020 Baseline
          </div>
          <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 3vw, 26px)', fontWeight: 800, color: P, letterSpacing: '-0.02em' }}>
            Plots &amp; Satellite Verification
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: '#526273' }}>
            Click any plot below to fly the satellite map straight to its WGS 84 polygon and inspect its illustrative Dec 31, 2020 baseline status.
          </p>
        </div>

        {/* Vertical filter pills */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => { setVertical('all'); setSelectedPlotId(null); }}
            style={{
              padding: '6px 12px',
              borderRadius: 99,
              border: `1px solid ${vertical === 'all' ? P : '#d5dfe8'}`,
              background: vertical === 'all' ? P : '#fff',
              color: vertical === 'all' ? '#fff' : '#475569',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            All ({SHARK_PLOTS.length})
          </button>
          {(['soy', 'wood', 'rubber', 'coffee', 'cocoa'] as const).map((vid) => (
            <button
              key={vid}
              type="button"
              onClick={() => { setVertical(vid); setSelectedPlotId(null); }}
              style={{
                padding: '6px 12px',
                borderRadius: 99,
                border: `1px solid ${vertical === vid ? A : '#d5dfe8'}`,
                background: vertical === vid ? SHARK_BRAND.accentTint : '#fff',
                color: vertical === vid ? A : '#475569',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {SHARK_VERTICAL_META[vid].short}
            </button>
          ))}
        </div>
      </div>

      {/* Real Leaflet Map Card */}
      <div style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '0 4px' }}>
          <span style={{ fontSize: 12, color: '#526273', fontWeight: 600 }}>
            Showing {filteredPlots.length} illustrative WGS 84 plot polygon{filteredPlots.length !== 1 ? 's' : ''}
            {selectedPlot ? ` · Centered on ${selectedPlot.farmer_name}` : ''}
          </span>
          {selectedPlot && (
            <button
              type="button"
              onClick={() => setSelectedPlotId(null)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px', borderRadius: 7, border: '1px solid #cbd5e1', background: '#fff', color: P, fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
            >
              <X size={12} weight="bold" /> Reset Map View
            </button>
          )}
        </div>

        <FarmerMap
          farmers={filteredPlots}
          height={420}
          selectedFarmerId={selectedPlotId}
          onFarmerClick={(f) => setSelectedPlotId(f.id)}
        />
      </div>

      {/* Selected Plot Dec 31, 2020 Baseline Panel */}
      {selectedPlot && (
        <section style={{ background: '#fff', border: `1px solid ${SHARK_BRAND.accentBorder}`, borderLeft: `4px solid ${A}`, borderRadius: 14, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: SHARK_VERTICAL_META[selectedPlot.vertical].badgeBg, color: SHARK_VERTICAL_META[selectedPlot.vertical].badgeText }}>
                  {selectedPlot.verticalLabel}
                </span>
                <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: STATUS_BADGE[selectedPlot.satellite_status].bg, color: STATUS_BADGE[selectedPlot.satellite_status].color }}>
                  {STATUS_BADGE[selectedPlot.satellite_status].label}
                </span>
              </div>
              <h2 style={{ margin: '0 0 2px', fontSize: 16, fontWeight: 800, color: P }}>{selectedPlot.farmer_name}</h2>
              <div style={{ fontSize: 12, color: '#64748b' }}>
                {selectedPlot.village}, {selectedPlot.district}, {selectedPlot.state}, {selectedPlot.country} · {selectedPlot.land_area_hectares.toFixed(2)} ha · {selectedPlot.crop_type}
              </div>
            </div>
            <button
              type="button"
              onClick={() => router.push(`/shark/passport/${selectedPlot.shipmentId}`)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 13px', borderRadius: 8, border: 'none', background: P, color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              <FileText size={14} weight="duotone" />
              Open Shipment Passport
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(155px, 100%), 1fr))', gap: 10, fontSize: 12 }}>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 9, padding: '9px 11px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Cutoff Baseline</div>
              <div style={{ fontWeight: 800, color: P, marginTop: 2 }}>Dec 31, 2020</div>
              <div style={{ fontSize: 10.5, color: '#64748b' }}>Scene: {selectedPlot.satellite_evidence.baselineDate}</div>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 9, padding: '9px 11px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>NDVI (2020 → Latest)</div>
              <div style={{ fontWeight: 800, color: A, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
                {selectedPlot.satellite_evidence.ndvi2020.toFixed(2)} → {selectedPlot.satellite_evidence.ndviCurrent.toFixed(2)}
              </div>
              <div style={{ fontSize: 10.5, color: '#64748b' }}>Illustrative optical check</div>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 9, padding: '9px 11px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Sentinel-1 SAR</div>
              <div style={{ fontWeight: 800, color: P, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
                {selectedPlot.satellite_evidence.sarVhDeltaDb > 0 ? '+' : ''}
                {selectedPlot.satellite_evidence.sarVhDeltaDb} dB VH
              </div>
              <div style={{ fontSize: 10.5, color: '#64748b' }}>Cloud: {selectedPlot.satellite_evidence.cloudCoverPct}%</div>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 9, padding: '9px 11px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>WGS 84 (6-dec)</div>
              <div style={{ fontWeight: 700, color: P, marginTop: 2, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 11 }}>
                {selectedPlot.gps_latitude.toFixed(6)}, {selectedPlot.gps_longitude.toFixed(6)}
              </div>
              <div style={{ fontSize: 10.5, color: '#64748b' }}>Closed Polygon</div>
            </div>
          </div>

          <div style={{ fontSize: 11.5, color: '#475569', background: '#f4f7fa', borderRadius: 8, padding: '8px 12px' }}>
            <strong>Illustrative Screening Note:</strong> {selectedPlot.satellite_evidence.mitigationReason}
          </div>
        </section>
      )}

      {/* Plot Directory */}
      <section style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 800, color: P }}>Sample Plot Directory</h2>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>{filteredPlots.length} plots</span>
        </div>

        <div className="nx-desktop-only" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: 11 }}>
                <th style={{ padding: '10px 18px' }}>Plot</th>
                <th style={{ padding: '10px 14px' }}>Vertical</th>
                <th style={{ padding: '10px 14px' }}>Region</th>
                <th style={{ padding: '10px 14px' }}>Coordinates</th>
                <th style={{ padding: '10px 14px' }}>Area</th>
                <th style={{ padding: '10px 18px' }}>Dec 2020 Baseline</th>
              </tr>
            </thead>
            <tbody>
              {filteredPlots.map((p) => {
                const vm = SHARK_VERTICAL_META[p.vertical];
                const st = STATUS_BADGE[p.satellite_status];
                const isSel = selectedPlotId === p.id;
                return (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedPlotId(p.id)}
                    style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer', background: isSel ? SHARK_BRAND.accentTint : 'transparent' }}
                  >
                    <td style={{ padding: '11px 18px', fontWeight: 700, color: P }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={14} weight="duotone" color={isSel ? A : '#64748b'} />
                        {p.farmer_name}
                      </span>
                    </td>
                    <td style={{ padding: '11px 14px' }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText }}>
                        {vm.short}
                      </span>
                    </td>
                    <td style={{ padding: '11px 14px', color: '#475569' }}>{p.district}, {p.state} ({p.countryCode})</td>
                    <td style={{ padding: '11px 14px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 11, color: '#334155', fontVariantNumeric: 'tabular-nums' }}>
                      {p.gps_latitude.toFixed(6)}, {p.gps_longitude.toFixed(6)}
                    </td>
                    <td style={{ padding: '11px 14px', fontWeight: 700, color: P, fontVariantNumeric: 'tabular-nums' }}>{p.land_area_hectares.toFixed(2)} ha</td>
                    <td style={{ padding: '11px 18px' }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 9px', borderRadius: 99, background: st.bg, color: st.color }}>
                        {st.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="nx-mobile-only" style={{ padding: 12 }}>
          {filteredPlots.map((p) => {
            const vm = SHARK_VERTICAL_META[p.vertical];
            const st = STATUS_BADGE[p.satellite_status];
            const isSel = selectedPlotId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlotId(p.id)}
                style={{ width: '100%', textAlign: 'left', background: isSel ? SHARK_BRAND.accentTint : '#f8fafc', border: `1px solid ${isSel ? SHARK_BRAND.accentBorder : '#e2e8f0'}`, borderRadius: 12, padding: 12, cursor: 'pointer', marginBottom: 8 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText }}>{vm.short}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: st.bg, color: st.color }}>{st.label}</span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: P }}>{p.farmer_name}</div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{p.district}, {p.country} · {p.land_area_hectares.toFixed(2)} ha</div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default function SharkFarmersPage() {
  return (
    <Suspense fallback={<div style={{ padding: 32, color: '#64748b', fontSize: 13 }}>Loading map view…</div>}>
      <SharkFarmersContent />
    </Suspense>
  );
}
