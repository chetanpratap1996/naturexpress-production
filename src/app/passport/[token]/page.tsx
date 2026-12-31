'use client';

import { use, useEffect, useState } from 'react';
import PassportView, { type PassportData } from '@/components/PassportView';

export default function EUDRPassportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<PassportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [whiteLabelBrand, setWhiteLabelBrand] = useState<string | null>(null);
  const [whiteLabelAccent, setWhiteLabelAccent] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const qs = new URLSearchParams(window.location.search);
    const b = qs.get('brand')?.trim();
    if (b && b.length <= 64) setWhiteLabelBrand(b);
    const acc = qs.get('accent')?.trim().replace(/^#/, '');
    if (acc && /^[0-9a-fA-F]{6}$/.test(acc)) setWhiteLabelAccent(`#${acc}`);
  }, []);

  useEffect(() => {
    fetch(`/api/passport/${encodeURIComponent(token)}`)
      .then(r => r.json())
      .then(json => {
        if (json.error) setError(json.error);
        else setData(json.passport);
      })
      .catch(() => setError('Failed to load EUDR Passport'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div style={{ minHeight: '100dvh', background: '#f5f5f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, fontFamily: 'var(--font-inter, Inter), system-ui, sans-serif' }}>
        <div style={{ width: 28, height: 28, borderRadius: 99, border: '3px solid #d1d5db', borderTopColor: '#0f4c3a', animation: 'nx-spin 0.8s linear infinite' }} />
        <p style={{ color: '#475569', fontSize: 13.5, fontWeight: 600, margin: 0 }}>Verifying EUDR Traceability Passport…</p>
        <style>{`@keyframes nx-spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ minHeight: '100dvh', background: '#f5f5f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-inter, Inter), system-ui, sans-serif', padding: 24 }}>
        <div style={{ background: '#fff', border: '1px solid #fecaca', borderRadius: 16, padding: 32, maxWidth: 420, textAlign: 'center', boxShadow: '0 8px 30px rgba(15,23,42,0.06)' }}>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: '#b91c1c', margin: '0 0 8px', fontFamily: 'var(--font-outfit, Outfit), sans-serif' }}>Passport Not Found</h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>{error || 'Invalid or expired EUDR verification link.'}</p>
        </div>
      </div>
    );
  }

  return (
    <PassportView
      data={data}
      token={token}
      initialWhiteLabelBrand={whiteLabelBrand}
      initialWhiteLabelAccent={whiteLabelAccent}
    />
  );
}
