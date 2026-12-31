'use client';

import { Warehouse, ArrowRight } from '@phosphor-icons/react';
import {
  SHARK_BRAND,
  SHARK_REEXPORT_LOTS,
  SHARK_VERTICAL_META,
} from '@/lib/demoTenants/shark';

const P = SHARK_BRAND.primary;
const A = SHARK_BRAND.accent;

const STATUS_CFG: Record<string, { bg: string; color: string; label: string }> = {
  allocated: { bg: '#dcfce7', color: '#15803d', label: 'Fully Allocated' },
  partial: { bg: '#e0f2fe', color: '#0369a1', label: 'Partially Split' },
  pending_ref: { bg: '#fef3c7', color: '#b45309', label: 'Awaiting DDS Ref' },
};

export default function SharkReExportPage() {
  return (
    <div style={{ padding: '24px clamp(16px, 3vw, 32px) 36px', maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: A, marginBottom: 4 }}>
          <Warehouse size={14} weight="duotone" />
          EU Importer Allocation · TARIC / Customs Codes
        </div>
        <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 3vw, 26px)', fontWeight: 800, color: P, letterSpacing: '-0.02em' }}>
          EU Re-Export Desk
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#526273' }}>
          Split incoming bulk consignments at Rotterdam, Hamburg &amp; Antwerp while chaining upstream DDS reference numbers to downstream EU buyers.
        </p>
      </div>

      {/* Allocation Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {SHARK_REEXPORT_LOTS.map((lot) => {
          const vm = SHARK_VERTICAL_META[lot.vertical];
          const st = STATUS_CFG[lot.status];
          const pct = Math.round((lot.allocatedMt / lot.incomingMt) * 100);
          return (
            <div key={lot.id} style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: vm.badgeBg, color: vm.badgeText }}>{vm.short}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 9px', borderRadius: 99, background: st.bg, color: st.color }}>{st.label}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: '#f1f5f9', color: P, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>{lot.taricCode}</span>
                  </div>
                  <h2 style={{ margin: '0 0 2px', fontSize: 15.5, fontWeight: 800, color: P }}>
                    {lot.euPort} · {lot.parentDds}
                  </h2>
                  <div style={{ fontSize: 12, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span>{lot.euOperator}</span>
                    <ArrowRight size={12} weight="bold" color={A} />
                    <strong style={{ color: '#334155' }}>{lot.downstreamBuyer}</strong>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Customs Ref</div>
                  <div style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12, fontWeight: 700, color: P }}>{lot.customsRef}</div>
                </div>
              </div>

              <div className="nx-grid-3">
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '9px 12px' }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Incoming Bulk</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: P, fontVariantNumeric: 'tabular-nums' }}>{lot.incomingMt.toFixed(1)} MT</div>
                </div>
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '9px 12px' }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Allocated Downstream</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: A, fontVariantNumeric: 'tabular-nums' }}>{lot.allocatedMt.toFixed(1)} MT</div>
                </div>
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '9px 12px' }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Remaining Balance</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#334155', fontVariantNumeric: 'tabular-nums' }}>{lot.remainingMt.toFixed(1)} MT</div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b', marginBottom: 4 }}>
                  <span>Mass-balance allocation progress</span>
                  <strong style={{ color: P, fontVariantNumeric: 'tabular-nums' }}>{pct}%</strong>
                </div>
                <div style={{ height: 7, borderRadius: 99, background: '#e2e8f0', overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? A : P, borderRadius: 99 }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
