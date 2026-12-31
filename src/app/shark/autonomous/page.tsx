'use client';

import { useRouter } from 'next/navigation';
import { Pulse, CaretRight, Broadcast, ShieldCheck, Warning, Clock } from '@phosphor-icons/react';
import {
  SHARK_BRAND,
  SHARK_WATCH_ALERTS,
  SHARK_VERTICAL_META,
} from '@/lib/demoTenants/shark';

const P = SHARK_BRAND.primary;
const A = SHARK_BRAND.accent;

const SEV_CFG = {
  clear: { bg: '#dcfce7', color: '#15803d', label: 'Clear', icon: <ShieldCheck size={16} weight="duotone" color="#15803d" /> },
  attention: { bg: '#ffedd5', color: '#c2410c', label: 'Attention', icon: <Warning size={16} weight="duotone" color="#c2410c" /> },
  queued: { bg: '#dbeafe', color: '#1d4ed8', label: 'Queued', icon: <Clock size={16} weight="duotone" color="#1d4ed8" /> },
};

export default function SharkAutonomousPage() {
  const router = useRouter();

  return (
    <div style={{ padding: '24px clamp(16px, 3vw, 32px) 36px', maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: A, marginBottom: 4 }}>
          <Pulse size={14} weight="duotone" />
          Orbital Watchtower · Illustrative Monitoring Log
        </div>
        <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 3vw, 26px)', fontWeight: 800, color: P, letterSpacing: '-0.02em' }}>
          Autopilot &amp; Watch
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#526273' }}>
          Continuous post-2020 change monitoring across Sentinel-2 optical, Sentinel-1 SAR, WDPA buffer scans, and TRACES pre-flight checks.
        </p>
      </div>

      {/* Monitoring Status Strip */}
      <div className="nx-grid-3">
        {[
          { label: 'Active Watch Rules', val: '4 sensors', sub: 'S2 Optical · S1 SAR · WDPA · GeoJSON' },
          { label: 'Monitored Plots', val: '10 plots', sub: 'Across MP, KL, KA, Togo & Benin' },
          { label: 'Open Exceptions', val: '2 items', sub: '1 thinning review · 1 cloud-cover retry' },
        ].map((k) => (
          <div key={k.label} style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 14, padding: '15px 17px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b' }}>{k.label}</div>
              <div style={{ fontSize: 21, fontWeight: 800, color: P, marginTop: 2 }}>{k.val}</div>
              <div style={{ fontSize: 11, color: '#64748b' }}>{k.sub}</div>
            </div>
            <span style={{ width: 38, height: 38, borderRadius: 10, background: SHARK_BRAND.accentTint, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Broadcast size={18} weight="duotone" color={A} />
            </span>
          </div>
        ))}
      </div>

      {/* Event Stream */}
      <section style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0' }}>
          <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 800, color: P }}>Recent Automated Sweep Events</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {SHARK_WATCH_ALERTS.map((ev) => {
            const vm = SHARK_VERTICAL_META[ev.vertical];
            const sev = SEV_CFG[ev.severity];
            return (
              <div
                key={ev.id}
                style={{ padding: '14px 18px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flex: '1 1 320px' }}>
                  <span style={{ width: 34, height: 34, borderRadius: 9, background: sev.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                    {sev.icon}
                  </span>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginBottom: 3 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText }}>{vm.short}</span>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: '#f1f5f9', color: P }}>{ev.sensor}</span>
                      <span style={{ fontSize: 10.5, color: '#64748b', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>{ev.timestamp}</span>
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: P }}>{ev.plotName}</div>
                    <div style={{ fontSize: 12, color: '#526273', marginTop: 2, lineHeight: 1.45 }}>{ev.message}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => router.push(`/shark/passport/${ev.shipmentId}`)}
                  style={{ background: SHARK_BRAND.accentTint, color: A, border: 'none', borderRadius: 8, padding: '7px 11px', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}
                >
                  Open Passport <CaretRight size={11} weight="bold" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
