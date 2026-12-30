'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { validateInboundDdsReference } from '@/lib/ddsReferenceValidator';
import { playErrorThud, playSuccessChime } from '@/lib/microFeedback';

/**
 * Inbound EU TRACES NT DDS Reference & Verification Number Checker.
 * Comparable to LiveEO TradeAware's existing-DDS validation workflow.
 */
export default function InboundDdsValidatorCard() {
  const [refNum, setRefNum] = useState('');
  const [verNum, setVerNum] = useState('');
  const [checked, setChecked] = useState(false);

  const result = useMemo(() => {
    if (!checked && !refNum.trim()) return null;
    return validateInboundDdsReference({
      referenceNumber: refNum,
      verificationNumber: verNum,
    });
  }, [checked, refNum, verNum]);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    setChecked(true);
    const r = validateInboundDdsReference({ referenceNumber: refNum, verificationNumber: verNum });
    if (r.validFormat) playSuccessChime();
    else playErrorThud();
  };

  return (
    <div style={{ background: '#fff', border: '1px solid #d4e6dc', borderRadius: 16, padding: '18px 20px', boxShadow: '0 2px 10px rgba(15,76,58,0.04)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
        <div style={{ width: 32, height: 32, borderRadius: 9, background: '#eaf2ee', color: '#0f4c3a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <ShieldCheck size={18} weight="duotone" />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Validate Supplier DDS Reference (Inbound Check)</h3>
          <p style={{ margin: '1px 0 0', fontSize: 11.5, color: '#64748b' }}>
            Screen an already-submitted EU TRACES NT reference before accepting or chaining a supplier shipment
          </p>
        </div>
      </div>

      <form onSubmit={handleCheck} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, alignItems: 'end' }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
            DDS Reference Number *
          </label>
          <input
            value={refNum}
            onChange={(e) => { setRefNum(e.target.value); setChecked(false); }}
            placeholder="e.g. 26DE0001234567"
            style={{ width: '100%', boxSizing: 'border-box', padding: '9px 11px', borderRadius: 9, border: '1.5px solid #cbd5e1', fontSize: 13, fontFamily: 'monospace' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
            Verification Number (optional)
          </label>
          <input
            value={verNum}
            onChange={(e) => { setVerNum(e.target.value); setChecked(false); }}
            placeholder="e.g. VER8842AB"
            style={{ width: '100%', boxSizing: 'border-box', padding: '9px 11px', borderRadius: 9, border: '1.5px solid #cbd5e1', fontSize: 13, fontFamily: 'monospace' }}
          />
        </div>
        <button
          type="submit"
          className="nx-btn-press"
          style={{ padding: '10px 16px', borderRadius: 9, border: 'none', background: '#0f4c3a', color: '#fff', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}
        >
          Validate Reference
        </button>
      </form>

      {result && checked && (
        <div
          style={{
            marginTop: 12,
            padding: '11px 13px',
            borderRadius: 10,
            background: result.validFormat ? '#f0fdf4' : '#fef2f2',
            border: `1px solid ${result.validFormat ? '#bbf7d0' : '#fecaca'}`,
            fontSize: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: result.validFormat ? '#166534' : '#991b1b', marginBottom: 4 }}>
            {result.validFormat ? <CheckCircle size={15} weight="fill" /> : <WarningCircle size={15} weight="fill" />}
            {result.validFormat
              ? `Valid TRACES NT Format${result.inferredCountry ? ` · ${result.inferredCountry}` : ''}${result.inferredYear ? ` · ${result.inferredYear}` : ''}`
              : 'Format Check Failed'}
          </div>
          {result.issues.map((msg, i) => (
            <div key={`i-${i}`} style={{ color: '#991b1b', marginTop: 2 }}>• {msg}</div>
          ))}
          {result.notes.map((msg, i) => (
            <div key={`n-${i}`} style={{ color: '#475569', marginTop: 2 }}>• {msg}</div>
          ))}
        </div>
      )}
    </div>
  );
}
