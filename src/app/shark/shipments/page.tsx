'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CaretRight, MagnifyingGlass, FileText } from '@phosphor-icons/react';
import {
  SHARK_BRAND,
  SHARK_SHIPMENTS,
  SHARK_VERTICAL_META,
  type SharkVerticalId,
} from '@/lib/demoTenants/shark';

const P = SHARK_BRAND.primary;
const A = SHARK_BRAND.accent;

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  ready: { bg: '#dcfce7', color: '#15803d', label: 'Ready for EU' },
  review: { bg: '#ffedd5', color: '#c2410c', label: 'Review Open' },
  draft: { bg: '#dbeafe', color: '#1d4ed8', label: 'Pending SAR' },
};

export default function SharkShipmentsPage() {
  const router = useRouter();
  const [vertical, setVertical] = useState<SharkVerticalId | 'all'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SHARK_SHIPMENTS.filter((s) => {
      if (vertical !== 'all' && s.vertical !== vertical) return false;
      if (!q) return true;
      return (
        s.reference_number.toLowerCase().includes(q) ||
        s.commodity.toLowerCase().includes(q) ||
        s.origin_region.toLowerCase().includes(q) ||
        s.buyer_name.toLowerCase().includes(q) ||
        s.hs_code.toLowerCase().includes(q)
      );
    });
  }, [vertical, query]);

  return (
    <div style={{ padding: '24px clamp(16px, 3vw, 32px) 36px', maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 3vw, 26px)', fontWeight: 800, color: P, letterSpacing: '-0.02em' }}>
          Shipments &amp; Consignments
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#526273' }}>
          Click any shipment to open its real EU Buyer Compliance Passport branded for {SHARK_BRAND.name}.
        </p>
      </div>

      {/* Filters */}
      <div style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 14, padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setVertical('all')}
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
            All ({SHARK_SHIPMENTS.length})
          </button>
          {(['soy', 'wood', 'rubber', 'coffee', 'cocoa'] as const).map((vid) => (
            <button
              key={vid}
              type="button"
              onClick={() => setVertical(vid)}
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

        <div style={{ position: 'relative', minWidth: 220, flex: '0 1 280px' }}>
          <MagnifyingGlass size={14} weight="duotone" color="#64748b" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reference, HS code, buyer…"
            style={{ width: '100%', padding: '7px 10px 7px 30px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12.5, color: '#0f172a', background: '#f8fafc' }}
          />
        </div>
      </div>

      {/* Desktop table */}
      <div className="nx-desktop-only" style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: 11 }}>
                <th style={{ padding: '11px 18px' }}>Reference / Invoice</th>
                <th style={{ padding: '11px 14px' }}>Vertical &amp; Scheme</th>
                <th style={{ padding: '11px 14px' }}>Origin</th>
                <th style={{ padding: '11px 14px' }}>Buyer (EU)</th>
                <th style={{ padding: '11px 14px' }}>Net Mass</th>
                <th style={{ padding: '11px 14px' }}>Status</th>
                <th style={{ padding: '11px 18px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const vm = SHARK_VERTICAL_META[s.vertical];
                const st = STATUS_STYLE[s.status];
                return (
                  <tr
                    key={s.id}
                    onClick={() => router.push(`/shark/passport/${s.id}`)}
                    style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '13px 18px' }}>
                      <div style={{ fontWeight: 700, color: P, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12 }}>{s.reference_number}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>HS {s.hs_code} · {s.invoice_number}</div>
                    </td>
                    <td style={{ padding: '13px 14px' }}>
                      <span style={{ display: 'inline-block', fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText, marginBottom: 2 }}>
                        {vm.label}
                      </span>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{s.scheme}</div>
                    </td>
                    <td style={{ padding: '13px 14px', color: '#334155' }}>
                      <div style={{ fontWeight: 600 }}>{s.origin_region}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{s.origin_risk_tier}</div>
                    </td>
                    <td style={{ padding: '13px 14px', color: '#334155' }}>
                      <div style={{ fontWeight: 600 }}>{s.buyer_name}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>EU · {s.buyer_country}</div>
                    </td>
                    <td style={{ padding: '13px 14px', fontWeight: 700, color: P, fontVariantNumeric: 'tabular-nums' }}>
                      {s.net_mass_kg.toLocaleString('en-US')} kg
                    </td>
                    <td style={{ padding: '13px 14px' }}>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: st.bg, color: st.color }}>
                        {st.label}
                      </span>
                    </td>
                    <td style={{ padding: '13px 18px', textAlign: 'right' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 11px', borderRadius: 8, background: SHARK_BRAND.accentTint, color: A, fontSize: 11.5, fontWeight: 700 }}>
                        <FileText size={13} weight="duotone" />
                        Passport
                        <CaretRight size={11} weight="bold" />
                      </span>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>
                    No sample shipments match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="nx-mobile-only">
        {filtered.map((s) => {
          const vm = SHARK_VERTICAL_META[s.vertical];
          const st = STATUS_STYLE[s.status];
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => router.push(`/shark/passport/${s.id}`)}
              style={{ width: '100%', textAlign: 'left', background: '#fff', border: '1px solid #dde5ee', borderRadius: 14, padding: 14, cursor: 'pointer', marginBottom: 10 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontWeight: 800, color: P, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12 }}>{s.reference_number}</span>
                <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: st.bg, color: st.color }}>{st.label}</span>
              </div>
              <div style={{ marginBottom: 4 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText }}>{vm.label}</span>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>{s.origin_region} → {s.buyer_name} ({s.buyer_country})</div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 4, display: 'flex', justifyContent: 'space-between' }}>
                <span>HS {s.hs_code} · {s.net_mass_kg.toLocaleString('en-US')} kg</span>
                <span style={{ color: A, fontWeight: 700 }}>Open Passport →</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
