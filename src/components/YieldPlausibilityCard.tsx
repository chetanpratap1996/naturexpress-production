'use client';

import { useMemo, useState } from 'react';
import { Scales, CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { evaluateYieldPlausibility } from '@/lib/yieldPlausibility';

interface YieldPlausibilityCardProps {
  productType?: string | null;
  totalAreaHa: number;
  initialNetWeightKg?: number | null;
}

export default function YieldPlausibilityCard({
  productType,
  totalAreaHa,
  initialNetWeightKg = null,
}: YieldPlausibilityCardProps) {
  const [weightKg, setWeightKg] = useState<string>(
    initialNetWeightKg && initialNetWeightKg > 0 ? String(initialNetWeightKg) : ''
  );

  const result = useMemo(
    () =>
      evaluateYieldPlausibility({
        productType,
        claimedNetWeightKg: weightKg ? Number(weightKg) : null,
        totalPlotAreaHa: totalAreaHa,
      }),
    [productType, weightKg, totalAreaHa]
  );

  const palette =
    result.status === 'plausible'
      ? { bg: '#dcfce7', border: '#bbf7d0', color: '#15803d', label: 'Plausible Yield' }
      : result.status === 'elevated'
        ? { bg: '#fef3c7', border: '#fde68a', color: '#92400e', label: 'Elevated Yield' }
        : result.status === 'implausible'
          ? { bg: '#fee2e2', border: '#fecaca', color: '#b91c1c', label: 'Laundering Flag' }
          : { bg: '#f1f5f9', border: '#e2e8f0', color: '#475569', label: 'Enter Net Weight' };

  return (
    <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 14, padding: '14px 18px', boxShadow: '0 1px 4px rgba(15,23,42,0.05)', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Scales size={16} weight="duotone" color="#0f4c3a" />
          <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
            Anti-Laundering Yield Plausibility Guard
          </span>
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: palette.bg, color: palette.color, border: `1px solid ${palette.border}` }}>
          {palette.label}
        </span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#475569', fontWeight: 600 }}>
          Claimed Net Weight (kg):
          <input
            type="number"
            min={0}
            step="100"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            placeholder="e.g. 18000"
            style={{ width: 120, padding: '6px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, fontWeight: 700, color: '#0f172a' }}
          />
        </label>
        <span style={{ fontSize: 12, color: '#64748b' }}>
          Attached Area: <strong style={{ color: '#0f172a' }}>{totalAreaHa.toFixed(2)} ha</strong>
          {result.impliedKgPerHa !== null && (
            <>
              {' · '}Implied Yield: <strong style={{ color: palette.color }}>{result.impliedKgPerHa.toLocaleString()} kg/ha</strong>
              {' '}(max {result.band.maxPlausibleKgPerHa.toLocaleString()} kg/ha)
            </>
          )}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12, color: palette.color, background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 9, padding: '8px 12px' }}>
        {result.status === 'plausible' ? (
          <CheckCircle size={15} weight="fill" style={{ flexShrink: 0, marginTop: 1 }} />
        ) : (
          <WarningCircle size={15} weight="fill" style={{ flexShrink: 0, marginTop: 1 }} />
        )}
        <span>{result.message}</span>
      </div>
    </div>
  );
}
