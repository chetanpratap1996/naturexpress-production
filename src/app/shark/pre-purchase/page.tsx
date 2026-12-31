'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Warning, MapPin, CheckCircle, ArrowRight } from '@phosphor-icons/react';
import {
  SHARK_BRAND,
  SHARK_PRE_PURCHASE_PRESETS,
  SHARK_VERTICAL_META,
} from '@/lib/demoTenants/shark';

const P = SHARK_BRAND.primary;
const A = SHARK_BRAND.accent;

export default function SharkPrePurchasePage() {
  const router = useRouter();
  const [activeId, setActiveId] = useState(SHARK_PRE_PURCHASE_PRESETS[0].id);
  const preset = SHARK_PRE_PURCHASE_PRESETS.find((p) => p.id === activeId) ?? SHARK_PRE_PURCHASE_PRESETS[0];
  const vm = SHARK_VERTICAL_META[preset.vertical];
  const isOk = preset.verdict === 'proceed';

  return (
    <div style={{ padding: '24px clamp(16px, 3vw, 32px) 36px', maxWidth: 1100, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: A, marginBottom: 4 }}>
          <ShieldCheck size={14} weight="duotone" />
          Screen Before Buying · Interactive Preview
        </div>
        <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 3vw, 26px)', fontWeight: 800, color: P, letterSpacing: '-0.02em' }}>
          Pre-Purchase Risk Check
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#526273' }}>
          Select a sample supplier parcel below to simulate an instant Dec 31, 2020 baseline, polygon requirement &amp; risk-tier check before committing to a purchase.
        </p>
      </div>

      {/* Preset Selector */}
      <div className="nx-grid-4">
        {SHARK_PRE_PURCHASE_PRESETS.map((item) => {
          const active = item.id === preset.id;
          const m = SHARK_VERTICAL_META[item.vertical];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              style={{
                textAlign: 'left',
                background: active ? P : '#fff',
                color: active ? '#fff' : P,
                border: `1px solid ${active ? P : '#dde5ee'}`,
                borderRadius: 13,
                padding: '13px 14px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <span style={{ alignSelf: 'flex-start', fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: active ? 'rgba(255,255,255,0.16)' : m.badgeBg, color: active ? '#fff' : m.badgeText }}>
                {m.short} · HS {item.hsCode}
              </span>
              <div style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.3 }}>{item.label}</div>
              <div style={{ fontSize: 10.5, color: active ? 'rgba(255,255,255,0.75)' : '#64748b' }}>
                {item.verdict === 'proceed' ? '✓ Low-risk clear' : '! Review required'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Screening Result Card */}
      <section style={{ background: '#fff', border: '1px solid #dde5ee', borderTop: `4px solid ${isOk ? A : '#d97706'}`, borderRadius: 16, padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText }}>{vm.label}</span>
              <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 10px', borderRadius: 99, background: isOk ? '#dcfce7' : '#ffedd5', color: isOk ? '#15803d' : '#c2410c', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                {isOk ? <ShieldCheck size={13} weight="fill" /> : <Warning size={13} weight="fill" />}
                {isOk ? 'RECOMMENDATION: PROCEED' : 'RECOMMENDATION: HOLD FOR REVIEW'}
              </span>
            </div>
            <h2 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 800, color: P }}>{preset.label}</h2>
            <div style={{ fontSize: 12, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <MapPin size={13} weight="duotone" color={A} />
              {preset.country} · {preset.lat.toFixed(6)}, {preset.lng.toFixed(6)} · {preset.areaHa} ha
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push('/shark/farmers')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 9, border: 'none', background: P, color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
          >
            Inspect on Satellite Map <ArrowRight size={13} weight="bold" />
          </button>
        </div>

        <div className="nx-grid-4">
          {[
            { k: 'Country Risk Tier', v: preset.riskTier },
            { k: 'NDVI vs Dec 2020', v: preset.ndviDelta },
            { k: 'WDPA Overlap', v: preset.wdpaOverlap },
            { k: 'Geometry Rule', v: preset.areaHa > 4 ? 'Polygon Required (>4 ha)' : 'Point OK (≤4 ha)' },
          ].map((m) => (
            <div key={m.k} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{m.k}</div>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: P, marginTop: 3 }}>{m.v}</div>
            </div>
          ))}
        </div>

        <div style={{ fontSize: 12.5, color: '#334155', background: '#f4f7fa', borderRadius: 10, padding: '11px 14px', lineHeight: 1.5 }}>
          <strong>Illustrative Assessment:</strong> {preset.summary}
        </div>

        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: P, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
            Auditor Pre-Purchase Checklist
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {preset.checklist.map((step) => (
              <div key={step} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#334155', padding: '8px 11px', borderRadius: 9, border: '1px solid #e2e8f0', background: '#fff' }}>
                <CheckCircle size={16} weight="duotone" color={A} style={{ flexShrink: 0 }} />
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
