'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { FolderOpen, MagnifyingGlass, CaretRight, ShieldCheck } from '@phosphor-icons/react';
import {
  SHARK_BRAND,
  SHARK_DOCUMENTS,
  SHARK_VERTICAL_META,
  type SharkVerticalId,
} from '@/lib/demoTenants/shark';

const P = SHARK_BRAND.primary;
const A = SHARK_BRAND.accent;

export default function SharkDocumentsPage() {
  const router = useRouter();
  const [vertical, setVertical] = useState<SharkVerticalId | 'all'>('all');
  const [query, setQuery] = useState('');

  const docs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SHARK_DOCUMENTS.filter((d) => {
      if (vertical !== 'all' && d.vertical !== vertical) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.authority.toLowerCase().includes(q) ||
        d.refNumber.toLowerCase().includes(q)
      );
    });
  }, [vertical, query]);

  return (
    <div style={{ padding: '24px clamp(16px, 3vw, 32px) 36px', maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: A, marginBottom: 4 }}>
          <FolderOpen size={14} weight="duotone" />
          EUDR Art. 12 · 5-Year Retention Archive
        </div>
        <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 3vw, 26px)', fontWeight: 800, color: P, letterSpacing: '-0.02em' }}>
          Document Vault
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#526273' }}>
          Sample audit evidence records across land tenure, ProTerra certificates, MP transit passes, Board licences, and SAR reviews.
        </p>
      </div>

      {/* Filters & search */}
      <div style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 14, padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setVertical('all')} style={{ padding: '6px 12px', borderRadius: 99, border: `1px solid ${vertical === 'all' ? P : '#d5dfe8'}`, background: vertical === 'all' ? P : '#fff', color: vertical === 'all' ? '#fff' : '#475569', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            All ({SHARK_DOCUMENTS.length})
          </button>
          {(['soy', 'wood', 'rubber', 'coffee', 'cocoa'] as const).map((vid) => (
            <button key={vid} type="button" onClick={() => setVertical(vid)} style={{ padding: '6px 12px', borderRadius: 99, border: `1px solid ${vertical === vid ? A : '#d5dfe8'}`, background: vertical === vid ? SHARK_BRAND.accentTint : '#fff', color: vertical === vid ? A : '#475569', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
              {SHARK_VERTICAL_META[vid].short}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', minWidth: 210, flex: '0 1 260px' }}>
          <MagnifyingGlass size={14} weight="duotone" color="#64748b" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search certificate, authority, ref…" style={{ width: '100%', padding: '7px 10px 7px 30px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12.5, background: '#f8fafc', color: '#0f172a' }} />
        </div>
      </div>

      {/* Desktop table */}
      <div className="nx-desktop-only" style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: 11 }}>
                <th style={{ padding: '11px 18px' }}>Document Title &amp; Ref</th>
                <th style={{ padding: '11px 14px' }}>Category</th>
                <th style={{ padding: '11px 14px' }}>Vertical</th>
                <th style={{ padding: '11px 14px' }}>Issuing Authority</th>
                <th style={{ padding: '11px 14px' }}>Retain Until</th>
                <th style={{ padding: '11px 14px' }}>Status</th>
                <th style={{ padding: '11px 18px', textAlign: 'right' }}>Shipment</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => {
                const vm = SHARK_VERTICAL_META[d.vertical];
                return (
                  <tr key={d.id} onClick={() => router.push(`/shark/passport/${d.shipmentId}`)} style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}>
                    <td style={{ padding: '12px 18px' }}>
                      <div style={{ fontWeight: 700, color: P, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <ShieldCheck size={14} weight="duotone" color={d.status === 'verified' ? A : '#d97706'} />
                        {d.title}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#64748b', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>{d.refNumber} · {d.uploadedAt}</div>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#334155', fontWeight: 600 }}>{d.category}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText }}>{vm.short}</span>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>{d.authority}</td>
                    <td style={{ padding: '12px 14px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 11.5, color: P, fontWeight: 700 }}>{d.retentionUntil}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: d.status === 'verified' ? '#dcfce7' : '#fef3c7', color: d.status === 'verified' ? '#15803d' : '#b45309' }}>
                        {d.status === 'verified' ? 'Verified' : 'Pending Review'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'right' }}>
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
      </div>

      {/* Mobile cards */}
      <div className="nx-mobile-only">
        {docs.map((d) => {
          const vm = SHARK_VERTICAL_META[d.vertical];
          return (
            <button key={d.id} type="button" onClick={() => router.push(`/shark/passport/${d.shipmentId}`)} style={{ width: '100%', textAlign: 'left', background: '#fff', border: '1px solid #dde5ee', borderRadius: 14, padding: 14, cursor: 'pointer', marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText }}>{vm.short} · {d.category}</span>
                <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: d.status === 'verified' ? '#dcfce7' : '#fef3c7', color: d.status === 'verified' ? '#15803d' : '#b45309' }}>{d.status === 'verified' ? 'Verified' : 'Review'}</span>
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: P }}>{d.title}</div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{d.authority} · Retain until {d.retentionUntil}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
