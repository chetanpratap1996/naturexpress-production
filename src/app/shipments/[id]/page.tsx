'use client';

import { use, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

// ─── Types ────────────────────────────────────────────────────────────────────
interface ShipmentDetail {
  id: string; shipment_name: string; product_type: string;
  destination_country: string; status: string; farmer_count: number;
  total_land_area: number; compliance_score: number | null;
  risk_level: string | null; pdf_url: string | null; xml_url: string | null;
  payment_status: string; amount_paid: number; created_at: string;
}
interface Farmer {
  id: string; farmer_name: string; village: string | null; district: string | null;
  state: string | null; gps_latitude: number; gps_longitude: number;
  land_area_hectares: number; satellite_status: string; deforestation_detected: boolean;
  gps_verified: boolean; crop_type: string; certification: string | null;
  satellite_checked_at: string | null;
}
interface AIAdvice {
  headline: string; compliance_score: number; risk_level: string;
  summary: string; ready_to_file_dds: boolean;
  blocking_issues: string[]; positive_signals: string[];
  action_items: { priority: string; title: string; detail: string; deadline: string }[];
}

// ─── Icon Components ──────────────────────────────────────────────────────────
const Icons = {
  Sat:  () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4M3.5 3.5a13 13 0 0 0 0 17M20.5 3.5a13 13 0 0 1 0 17"/></svg>,
  AI:   () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a10 10 0 1 0 10 10"/><path d="M12 6v6l4 2"/><path d="M18 2l2 2-2 2M22 2l-2 2 2 2"/></svg>,
  Cert: () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/><polyline points="9 11 10.5 12.5 13 10"/></svg>,
  Farm: () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  Back: () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>,
  DL:   () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  Warn: () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  Ok:   () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  Lock: () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  Spin: () => <div style={{ width: 16, height: 16, border: '2px solid currentColor', borderTopColor: 'transparent', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', opacity: 0.7 }} />,
};

// ─── Satellite status config ──────────────────────────────────────────────────
const satConfig = (status: string) => {
  const m: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    compliant: { bg: '#dcfce7', text: '#15803d', dot: '#22c55e', label: 'Compliant' },
    risk:      { bg: '#ffedd5', text: '#c2410c', dot: '#f97316', label: 'At Risk'   },
    failed:    { bg: '#fee2e2', text: '#b91c1c', dot: '#ef4444', label: 'Failed'    },
    pending:   { bg: '#f1f5f9', text: '#475569', dot: '#94a3b8', label: 'Pending'   },
  };
  return m[status] ?? m.pending;
};

// ─── Priority badge ───────────────────────────────────────────────────────────
const PriBadge = ({ p }: { p: string }) => {
  const m: Record<string, [string, string]> = {
    Critical: ['#fee2e2', '#b91c1c'], High: ['#ffedd5', '#c2410c'],
    Medium:   ['#fef3c7', '#b45309'], Low:  ['#f0f4ff', '#1d4ed8'],
  };
  const [bg, col] = m[p] ?? m.Low;
  return <span style={{ fontSize: 10, fontWeight: 700, background: bg, color: col, padding: '2px 7px', borderRadius: 8, letterSpacing: '0.04em' }}>{p}</span>;
};

// ─── Plan Gate overlay — inline, no external dependency ──────────────────────
function PlanGate({ allowed, feature, description, requiredPlan = 'Pro', children }: {
  allowed: boolean; feature: string; description: string;
  requiredPlan?: string; children: React.ReactNode;
}) {
  const router = useRouter();
  if (allowed) return <>{children}</>;
  return (
    <div style={{ background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, overflow: 'hidden' }}>
      {/* Blurred preview */}
      <div style={{ filter: 'blur(4px)', opacity: 0.3, pointerEvents: 'none', userSelect: 'none', maxHeight: 180, overflow: 'hidden' }}>
        {children}
      </div>
      {/* Paywall */}
      <div style={{ padding: '28px 24px', textAlign: 'center', background: 'linear-gradient(180deg, rgba(240,244,255,0) 0%, #f0f4ff 100%)', borderTop: '1px solid #e4eaf4' }}>
        <div style={{ width: 48, height: 48, background: 'linear-gradient(135deg, #1a56db, #3b82f6)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', color: '#fff' }}>
          <Icons.Lock />
        </div>
        <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{feature}</h3>
        <p style={{ margin: '0 0 4px', fontSize: 13, color: '#475569' }}>{description}</p>
        <p style={{ margin: '0 0 20px', fontSize: 12, color: '#94a3b8' }}>
          Available on <strong style={{ color: '#1a56db' }}>{requiredPlan}</strong> plan and above
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={() => router.push('/upgrade')}
            style={{ background: 'linear-gradient(135deg, #1a56db, #3b82f6)', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 22px', fontSize: 13, fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 10px rgba(26,86,219,0.28)' }}>
            Upgrade to {requiredPlan} →
          </button>
          <button onClick={() => router.push('/upgrade')}
            style={{ background: '#f0f4ff', border: '1px solid #c7d7fd', borderRadius: 10, padding: '10px 18px', fontSize: 13, fontWeight: 600, color: '#1a56db', cursor: 'pointer' }}>
            View plans
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── AI Advice Panel ──────────────────────────────────────────────────────────
function AIAdvisorPanel({ shipmentId, token }: { shipmentId: string; token: string }) {
  const [advice, setAdvice] = useState<AIAdvice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runAdvisor() {
    setLoading(true); setError(null);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ai-compliance-advisor`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ shipment_id: shipmentId }),
        }
      );
      if (!res.ok) { const e = await res.json(); throw new Error(e.error ?? 'AI advisor failed'); }
      const data = await res.json();
      setAdvice(data);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setLoading(false); }
  }

  const riskColors: Record<string, [string, string, string]> = {
    Low:      ['#f0fdf4', '#16a34a', '#dcfce7'],
    Medium:   ['#fffbeb', '#d97706', '#fef3c7'],
    High:     ['#fff7ed', '#c2410c', '#ffedd5'],
    Critical: ['#fef2f2', '#b91c1c', '#fee2e2'],
  };

  if (!advice) return (
    <div style={{ background: 'linear-gradient(135deg, #f0f4ff, #e8eeff)', border: '1px solid #c7d7fd', borderRadius: 14, padding: '20px 22px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <div style={{ width: 36, height: 36, background: 'linear-gradient(135deg, #1a56db, #3b82f6)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
          <Icons.AI />
        </div>
        <div>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>AI Compliance Advisor</p>
          <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>Powered by Claude · Analyses all farm data and generates a personalised action plan</p>
        </div>
      </div>
      {error && <div style={{ background: '#fee2e2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#b91c1c', marginBottom: 10 }}>{error}</div>}
      <button onClick={runAdvisor} disabled={loading}
        style={{ background: 'linear-gradient(135deg, #1a56db, #3b82f6)', color: '#fff', border: 'none', borderRadius: 9, padding: '10px 20px', fontSize: 13, fontWeight: 600, cursor: loading ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 2px 10px rgba(26,86,219,0.25)' }}>
        {loading ? <><Icons.Spin /> Analysing your shipment…</> : <><Icons.AI /> Run AI compliance analysis</>}
      </button>
    </div>
  );

  const [panelBg, scoreColor, badgeBg] = riskColors[advice.risk_level] ?? riskColors.Medium;

  return (
    <div style={{ background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, overflow: 'hidden' }}>
      <div style={{ background: panelBg, borderBottom: `2px solid ${scoreColor}`, padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, background: 'linear-gradient(135deg, #1a56db, #3b82f6)', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Icons.AI />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>AI Compliance Advisor</p>
            <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>{advice.headline}</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ background: badgeBg, border: `1px solid ${scoreColor}40`, borderRadius: 10, padding: '6px 14px', textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: 9, color: scoreColor, textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 700 }}>Risk level</p>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 800, color: scoreColor }}>{advice.risk_level}</p>
          </div>
          <div style={{ background: badgeBg, border: `1px solid ${scoreColor}40`, borderRadius: 10, padding: '6px 14px', textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: 9, color: scoreColor, textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 700 }}>Score</p>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 800, color: scoreColor }}>{advice.compliance_score}%</p>
          </div>
          <button onClick={() => setAdvice(null)}
            style={{ background: 'none', border: '1px solid #e4eaf4', borderRadius: 8, padding: '6px 12px', fontSize: 11, color: '#64748b', cursor: 'pointer', fontWeight: 600 }}>
            Refresh
          </button>
        </div>
      </div>
      <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <p style={{ margin: 0, fontSize: 13, color: '#374151', lineHeight: 1.6, background: '#f8fafc', borderRadius: 8, padding: '12px 14px', borderLeft: `3px solid ${scoreColor}` }}>
          {advice.summary}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 9, background: advice.ready_to_file_dds ? '#dcfce7' : '#fee2e2', border: `1px solid ${advice.ready_to_file_dds ? '#bbf7d0' : '#fecaca'}` }}>
          <span style={{ color: advice.ready_to_file_dds ? '#15803d' : '#b91c1c' }}>
            {advice.ready_to_file_dds ? <Icons.Ok /> : <Icons.Warn />}
          </span>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: advice.ready_to_file_dds ? '#15803d' : '#b91c1c' }}>
            {advice.ready_to_file_dds ? 'Ready to file DDS — all compliance checks passed' : 'Not yet ready to file DDS — resolve blocking issues first'}
          </p>
        </div>
        {advice.action_items.length > 0 && (
          <div>
            <p style={{ margin: '0 0 10px', fontSize: 12, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Action items</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {advice.action_items.map((a, i) => (
                <div key={i} style={{ background: '#f8fafc', border: '1px solid #e4eaf4', borderRadius: 9, padding: '12px 14px', borderLeft: `3px solid ${a.priority === 'Critical' ? '#ef4444' : a.priority === 'High' ? '#f97316' : a.priority === 'Medium' ? '#f59e0b' : '#1a56db'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{a.title}</p>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0, marginLeft: 10 }}>
                      <PriBadge p={a.priority} />
                      <span style={{ fontSize: 10, color: '#94a3b8', background: '#f1f5f9', padding: '2px 7px', borderRadius: 8 }}>{a.deadline}</span>
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>{a.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {advice.blocking_issues.length > 0 && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 9, padding: '12px 14px' }}>
              <p style={{ margin: '0 0 8px', fontSize: 11, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Blocking issues</p>
              <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {advice.blocking_issues.map((b, i) => <li key={i} style={{ fontSize: 12, color: '#7f1d1d' }}>{b}</li>)}
              </ul>
            </div>
          )}
          {advice.positive_signals.length > 0 && (
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 9, padding: '12px 14px' }}>
              <p style={{ margin: '0 0 8px', fontSize: 11, fontWeight: 700, color: '#15803d', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Positive signals</p>
              <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {advice.positive_signals.map((p, i) => <li key={i} style={{ fontSize: 12, color: '#14532d' }}>{p}</li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Certificate Panel ────────────────────────────────────────────────────────
function CertificatePanel({ shipmentId, token, existingUrl, onGenerated }: {
  shipmentId: string; token: string; existingUrl: string | null; onGenerated: (url: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [certUrl, setCertUrl] = useState<string | null>(existingUrl);

  async function generateCert() {
    setLoading(true); setError(null);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/generate-certificate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ shipment_id: shipmentId }),
        }
      );
      if (!res.ok) { const e = await res.json(); throw new Error(e.error ?? 'Generation failed'); }
      const data = await res.json();
      if (data.cert_url) { setCertUrl(data.cert_url); onGenerated(data.cert_url); }
      else throw new Error('No certificate URL returned');
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, padding: '18px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <div style={{ width: 34, height: 34, background: 'linear-gradient(135deg, #059669, #10b981)', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
          <Icons.Cert />
        </div>
        <div>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Compliance Certificate</p>
          <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>Branded PDF with QR code · Send to EU buyer for verification</p>
        </div>
      </div>
      {error && <div style={{ background: '#fee2e2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#b91c1c', marginBottom: 12 }}>{error}</div>}
      {certUrl ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <a href={certUrl} target="_blank" rel="noopener noreferrer"
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, background: 'linear-gradient(135deg, #059669, #10b981)', color: '#fff', border: 'none', borderRadius: 9, padding: '10px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer', textDecoration: 'none', boxShadow: '0 2px 8px rgba(5,150,105,0.25)' }}>
            <Icons.DL /> Download Certificate PDF
          </a>
          <button onClick={generateCert} disabled={loading}
            style={{ background: '#f8fafc', border: '1px solid #e4eaf4', borderRadius: 9, padding: '10px 14px', fontSize: 12, color: '#64748b', cursor: 'pointer', fontWeight: 600 }}>
            {loading ? <Icons.Spin /> : '↻'}
          </button>
        </div>
      ) : (
        <button onClick={generateCert} disabled={loading}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'linear-gradient(135deg, #059669, #10b981)', color: '#fff', border: 'none', borderRadius: 9, padding: '10px 18px', fontSize: 13, fontWeight: 600, cursor: loading ? 'wait' : 'pointer', boxShadow: '0 2px 8px rgba(5,150,105,0.2)' }}>
          {loading ? <><Icons.Spin /> Generating certificate…</> : <><Icons.Cert /> Generate compliance certificate</>}
        </button>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ShipmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: shipmentId } = use(params);
  const router = useRouter();
  const { user, loading } = useApp();
  const [shipment, setShipment]   = useState<ShipmentDetail | null>(null);
  const [farmers, setFarmers]     = useState<Farmer[]>([]);
  const [token, setToken]         = useState<string>('');
  const [fetching, setFetching]   = useState(true);
  const [activeTab, setActiveTab] = useState<'farmers' | 'advisor' | 'certificate'>('farmers');
  const [runningChecks, setRunningChecks] = useState(false);

  // ── Derive plan gates from user plan (no external hook needed) ──────────────
  const plan = user?.plan ?? 'Free';
  const canUseAIAdvisor      = plan !== 'Free';          // Basic+ has ai_advisor=false but Pro+ has true — gate on Pro
  const canGenerateCert      = plan !== 'Free';          // Basic+ can generate certificates

  useEffect(() => { if (!loading && !user) router.push('/'); }, [user, loading, router]);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setFetching(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      setToken(session?.access_token ?? '');
      const [shipRes, farmRes] = await Promise.all([
        supabase.from('shipments').select('*').eq('id', shipmentId).eq('user_id', user.id).is('deleted_at', null).single(),
        supabase.from('shipment_farmers').select('*').eq('shipment_id', shipmentId).is('deleted_at', null).order('farmer_name'),
      ]);
      if (shipRes.data) setShipment(shipRes.data as ShipmentDetail);
      setFarmers((farmRes.data ?? []) as Farmer[]);
    } catch (e) { console.error(e); }
    finally { setFetching(false); }
  }, [user?.id, shipmentId]);

  useEffect(() => { loadData(); }, [loadData]);

  async function runSatelliteChecks() {
    setRunningChecks(true);
    try {
      await supabase.rpc('trigger_shipment_satellite_checks', {
        p_shipment_id: shipmentId, p_user_id: user!.id,
      });
      await loadData();
    } catch (e) { console.error(e); }
    finally { setRunningChecks(false); }
  }

  if (loading || fetching) return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 36, height: 36, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', margin: '0 auto 10px' }} />
        <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Loading shipment…</p>
      </div>
    </div>
  );
  if (!user || !shipment) return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#64748b' }}>
      Shipment not found.
    </div>
  );

  const compliant = farmers.filter(f => f.satellite_status === 'compliant').length;
  const atRisk    = farmers.filter(f => f.satellite_status === 'risk').length;
  const pending   = farmers.filter(f => f.satellite_status === 'pending').length;
  const failed    = farmers.filter(f => f.satellite_status === 'failed').length;
  const pct = farmers.length > 0 ? Math.round((compliant / farmers.length) * 100) : 0;

  const statusPill = (s: string) => {
    const m: Record<string, [string, string]> = {
      draft:      ['#f1f5f9', '#475569'],
      processing: ['#dbeafe', '#1d4ed8'],
      completed:  ['#dcfce7', '#15803d'],
      paid:       ['#ede9fe', '#7c3aed'],
    };
    const [bg, col] = m[s] ?? m.draft;
    return <span style={{ fontSize: 11, fontWeight: 700, background: bg, color: col, padding: '3px 10px', borderRadius: 20 }}>{s}</span>;
  };

  const C: React.CSSProperties = { background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, boxShadow: '0 1px 3px rgba(15,23,42,0.05)' };

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* ── Topbar ─────────────────────────────────────────────── */}
      <header style={{ height: 60, background: '#fff', borderBottom: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', gap: 12, padding: '0 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <button onClick={() => router.push('/shipments/list')}
          style={{ display: 'flex', alignItems: 'center', gap: 5, background: '#f8fafc', border: '1px solid #e4eaf4', borderRadius: 8, padding: '6px 12px', fontSize: 12, color: '#475569', cursor: 'pointer', fontWeight: 500 }}>
          <Icons.Back /> Shipments
        </button>
        <span style={{ color: '#e4eaf4' }}>›</span>
        <h1 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#0f172a', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{shipment.shipment_name}</h1>
        {statusPill(shipment.status)}
      </header>

      <div style={{ padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 1200 }}>

        {/* ── Hero metric strip ───────────────────────────────── */}
        <div style={{ ...C, padding: '20px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0f172a' }}>{shipment.shipment_name}</h2>
                {statusPill(shipment.status)}
              </div>
              <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
                {shipment.product_type} → {shipment.destination_country} · {farmers.length} farmers · {Number(shipment.total_land_area || 0).toFixed(1)} ha
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={runSatelliteChecks}
                disabled={runningChecks || pending === 0}
                style={{ display: 'flex', alignItems: 'center', gap: 7, background: pending > 0 ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : '#f1f5f9', color: pending > 0 ? '#fff' : '#94a3b8', border: 'none', borderRadius: 9, padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: pending > 0 ? 'pointer' : 'not-allowed', boxShadow: pending > 0 ? '0 2px 8px rgba(26,86,219,0.2)' : 'none' }}>
                {runningChecks ? <><Icons.Spin /> Running…</> : <><Icons.Sat /> Run satellite checks {pending > 0 ? `(${pending})` : ''}</>}
              </button>
              <button onClick={() => router.push(`/shipments/${shipmentId}/farmers/add`)}
                style={{ display: 'flex', alignItems: 'center', gap: 7, background: '#f8fafc', border: '1px solid #e4eaf4', borderRadius: 9, padding: '9px 16px', fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>
                <Icons.Farm /> Add farmer
              </button>
            </div>
          </div>

          {/* Compliance bar */}
          <div style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>Overall compliance</span>
              <span style={{ fontSize: 14, fontWeight: 800, color: pct === 100 ? '#15803d' : pct >= 80 ? '#1a56db' : '#d97706' }}>{pct}%</span>
            </div>
            <div style={{ height: 8, background: '#f0f4ff', borderRadius: 99, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${pct}%`, background: pct === 100 ? '#22c55e' : pct >= 80 ? '#1a56db' : '#f97316', borderRadius: 99, transition: 'width 0.7s ease' }} />
            </div>
            <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
              {[['Compliant', compliant, '#22c55e'], ['At risk', atRisk, '#f97316'], ['Pending', pending, '#94a3b8'], ['Failed', failed, '#ef4444']].map(([l, v, c]) => (
                <div key={l as string} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <div style={{ width: 7, height: 7, borderRadius: '50%', background: c as string }} />
                  <span style={{ fontSize: 11, color: '#64748b' }}>{l}: <strong style={{ color: '#374151' }}>{v as number}</strong></span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Tab navigation ─────────────────────────────────── */}
        <div style={{ display: 'flex', gap: 2, background: '#fff', border: '1px solid #e4eaf4', borderRadius: 11, padding: 4, width: 'fit-content', boxShadow: '0 1px 3px rgba(15,23,42,0.05)' }}>
          {[
            { key: 'farmers',     label: `Farmers (${farmers.length})`, icon: <Icons.Farm /> },
            { key: 'advisor',     label: 'AI Advisor',                   icon: <Icons.AI />,   locked: !canUseAIAdvisor },
            { key: 'certificate', label: 'Certificate',                  icon: <Icons.Cert />, locked: !canGenerateCert },
          ].map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key as typeof activeTab)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: activeTab === tab.key ? 700 : 500, background: activeTab === tab.key ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : 'transparent', color: activeTab === tab.key ? '#fff' : '#64748b', transition: 'all 0.15s', boxShadow: activeTab === tab.key ? '0 2px 8px rgba(26,86,219,0.22)' : 'none' }}>
              {tab.icon} {tab.label}
              {tab.locked && <span style={{ fontSize: 10 }}>🔒</span>}
            </button>
          ))}
        </div>

        {/* ── Tab: Farmers ───────────────────────────────────── */}
        {activeTab === 'farmers' && (
          <div style={{ ...C, overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #f0f4ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Farm plots</p>
              <button onClick={() => router.push(`/shipments/${shipmentId}/farmers/add`)}
                style={{ fontSize: 11, color: '#1a56db', background: '#f0f4ff', border: '1px solid #c7d7fd', borderRadius: 7, padding: '4px 12px', cursor: 'pointer', fontWeight: 600 }}>
                + Add farmer
              </button>
            </div>
            {farmers.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                <div style={{ fontSize: 40, marginBottom: 10 }}>🌱</div>
                <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>No farmers yet</p>
                <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 16px' }}>Add farmers individually or upload a CSV</p>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                  <button onClick={() => router.push(`/shipments/${shipmentId}/farmers/add`)} style={{ background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Add farmer</button>
                  <button onClick={() => router.push('/shipments')} style={{ background: '#f0f4ff', border: '1px solid #c7d7fd', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 600, color: '#1a56db', cursor: 'pointer' }}>Upload CSV</button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr 80px 80px 90px', padding: '8px 20px', background: '#fafbfd', borderBottom: '1px solid #f0f4ff', gap: 8 }}>
                  {['Farmer', 'Location', 'GPS', 'Area', 'Crop', 'Satellite'].map(h => (
                    <span key={h} style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</span>
                  ))}
                </div>
                {farmers.map(f => {
                  const sc = satConfig(f.satellite_status);
                  return (
                    <div key={f.id}
                      style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr 80px 80px 90px', padding: '12px 20px', gap: 8, borderBottom: '1px solid #f8fafc', alignItems: 'center', transition: 'background 0.1s' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#f8fafc'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.farmer_name}</p>
                        {f.certification && <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>{f.certification}</p>}
                      </div>
                      <span style={{ fontSize: 11, color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}
                      </span>
                      <span style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'monospace' }}>
                        {f.gps_latitude?.toFixed(4)}, {f.gps_longitude?.toFixed(4)}
                      </span>
                      <span style={{ fontSize: 12, color: '#475569' }}>{f.land_area_hectares} ha</span>
                      <span style={{ fontSize: 11, color: '#475569' }}>{f.crop_type || '—'}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <div style={{ width: 7, height: 7, borderRadius: '50%', background: sc.dot, flexShrink: 0 }} />
                        <span style={{ fontSize: 11, fontWeight: 600, color: sc.text, background: sc.bg, padding: '2px 7px', borderRadius: 8 }}>{sc.label}</span>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}

        {/* ── Tab: AI Advisor — gated for Free plan ──────────── */}
        {activeTab === 'advisor' && token && (
          <PlanGate
            allowed={canUseAIAdvisor}
            feature="AI Compliance Advisor"
            description="Analyse your shipment with Claude AI — get a personalised action plan, risk score, and step-by-step instructions to achieve full EUDR compliance."
            requiredPlan="Pro"
          >
            <AIAdvisorPanel shipmentId={shipmentId} token={token} />
          </PlanGate>
        )}

        {/* ── Tab: Certificate — gated for Free plan ─────────── */}
        {activeTab === 'certificate' && token && (
          <PlanGate
            allowed={canGenerateCert}
            feature="Compliance Certificate"
            description="Generate a branded PDF certificate with QR code — share with EU buyers as proof of EUDR compliance."
            requiredPlan="Basic"
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <CertificatePanel
                shipmentId={shipmentId}
                token={token}
                existingUrl={shipment.pdf_url}
                onGenerated={url => setShipment(s => s ? { ...s, pdf_url: url } : s)}
              />
              <div style={{ ...C, padding: '16px 20px' }}>
                <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>What&apos;s in the certificate</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {[
                    '✓ Exporter company details & GSTIN',
                    '✓ Shipment name, product type, destination',
                    '✓ Full list of compliant farm plots with GPS',
                    '✓ Satellite verification status per plot',
                    '✓ Total land area covered',
                    '✓ QR code linking to live verification page',
                    '✓ EU Regulation 2023/1115 reference',
                    '✓ Print-to-PDF ready layout',
                  ].map(item => (
                    <div key={item} style={{ fontSize: 12, color: '#374151', display: 'flex', alignItems: 'center', gap: 6 }}>
                      {item}
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 12, padding: '10px 14px', background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 8, fontSize: 12, color: '#92400e' }}>
                  ⚠️ This certificate supports your due diligence but does not replace filing a DDS in EU TRACES NT. Generate your DDS separately.
                </div>
              </div>
            </div>
          </PlanGate>
        )}

      </div>

      <style>{`
        @keyframes nx-spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}
