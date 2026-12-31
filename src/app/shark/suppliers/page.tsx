'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Handshake, MapPin, CaretRight } from '@phosphor-icons/react';
import {
  SHARK_BRAND,
  SHARK_SUPPLIERS,
  SHARK_VERTICAL_META,
  type SharkVerticalId,
} from '@/lib/demoTenants/shark';

const P = SHARK_BRAND.primary;
const A = SHARK_BRAND.accent;

const STATUS_CFG: Record<string, { bg: string; color: string; label: string }> = {
  verified: { bg: '#dcfce7', color: '#15803d', label: 'Verified' },
  review: { bg: '#ffedd5', color: '#c2410c', label: 'Audit Review' },
  pending: { bg: '#dbeafe', color: '#1d4ed8', label: 'Pending SAR' },
};

export default function SharkSuppliersPage() {
  const router = useRouter();
  const [vertical, setVertical] = useState<SharkVerticalId | 'all'>('all');

  const items = useMemo(() => {
    if (vertical === 'all') return SHARK_SUPPLIERS;
    return SHARK_SUPPLIERS.filter((s) => s.vertical === vertical);
  }, [vertical]);

  return (
    <div style={{ padding: '24px clamp(16px, 3vw, 32px) 36px', maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: A, marginBottom: 4 }}>
          <Handshake size={14} weight="duotone" />
          Chain of Custody · Zero-Mixing Network
        </div>
        <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 3vw, 26px)', fontWeight: 800, color: P, letterSpacing: '-0.02em' }}>
          Suppliers &amp; Collection Centres
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#526273' }}>
          Silos, sawmills, rubber crumb units, curing works, and West Africa cocoa cooperatives mapped to sample EUDR lots.
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setVertical('all')}
          style={{ padding: '6px 12px', borderRadius: 99, border: `1px solid ${vertical === 'all' ? P : '#d5dfe8'}`, background: vertical === 'all' ? P : '#fff', color: vertical === 'all' ? '#fff' : '#475569', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
        >
          All ({SHARK_SUPPLIERS.length})
        </button>
        {(['soy', 'wood', 'rubber', 'coffee', 'cocoa'] as const).map((vid) => (
          <button
            key={vid}
            type="button"
            onClick={() => setVertical(vid)}
            style={{ padding: '6px 12px', borderRadius: 99, border: `1px solid ${vertical === vid ? A : '#d5dfe8'}`, background: vertical === vid ? SHARK_BRAND.accentTint : '#fff', color: vertical === vid ? A : '#475569', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
          >
            {SHARK_VERTICAL_META[vid].short}
          </button>
        ))}
      </div>

      {/* Card grid */}
      <div className="nx-grid-2">
        {items.map((sup) => {
          const vm = SHARK_VERTICAL_META[sup.vertical];
          const st = STATUS_CFG[sup.status];
          return (
            <div key={sup.id} style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 15, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText }}>{vm.short}</span>
                  <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: '#f1f5f9', color: '#334155' }}>{sup.type}</span>
                </div>
                <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 9px', borderRadius: 99, background: st.bg, color: st.color, flexShrink: 0 }}>{st.label}</span>
              </div>

              <div>
                <h2 style={{ margin: '0 0 3px', fontSize: 15, fontWeight: 800, color: P }}>{sup.name}</h2>
                <div style={{ fontSize: 12, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <MapPin size={13} weight="duotone" color={A} />
                  {sup.location} ({sup.country})
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '9px 11px', fontSize: 11.5 }}>
                <div>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Plots</div>
                  <div style={{ fontWeight: 800, color: P }}>{sup.linkedPlots}</div>
                </div>
                <div>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Capacity</div>
                  <div style={{ fontWeight: 800, color: P }}>{sup.capacityMt} MT</div>
                </div>
                <div>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Custody</div>
                  <div style={{ fontWeight: 700, color: A, fontSize: 10.5 }}>{sup.segregation}</div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingTop: 4, borderTop: '1px solid #f1f5f9', fontSize: 11.5 }}>
                <span style={{ color: '#64748b' }}>{sup.certification} · Audit {sup.lastAudit}</span>
                <button
                  type="button"
                  onClick={() => router.push(`/shark/passport/${sup.shipmentId}`)}
                  style={{ background: 'transparent', border: 'none', color: A, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
                >
                  Passport <CaretRight size={12} weight="bold" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
