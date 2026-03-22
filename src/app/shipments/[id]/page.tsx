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
}
interface AIAdvice {
  headline: string; compliance_score: number; risk_level: string; summary: string;
  ready_to_file_dds: boolean; blocking_issues: string[]; positive_signals: string[];
  action_items: { priority: string; title: string; detail: string; deadline: string }[];
}

// ─── Inline SVG icons ─────────────────────────────────────────────────────────
const Icons = {
  Back:  () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>,
  Sat:   () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/></svg>,
  AI:    () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-1.66Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-1.66Z"/></svg>,
  Cert:  () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/><polyline points="9 11 10.5 12.5 13 10"/></svg>,
  Farm:  () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  DL:    () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  Ok:    () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>,
  Warn:  () => <svg width="14" height="14" fill="#d97706" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>,
  Lock:  () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  File:  () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/></svg>,
  Plus:  () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Spin:  () => <div style={{ width: 15, height: 15, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />,
  SpinB: () => <div style={{ width: 15, height: 15, border: '2px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />,
};

// ─── Satellite status config ──────────────────────────────────────────────────
const SAT: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  compliant: { bg: '#f0fdf4', text: '#15803d', dot: '#22c55e', label: 'Compliant' },
  risk:      { bg: '#fff7ed', text: '#c2410c', dot: '#f97316', label: 'At Risk'   },
  failed:    { bg: '#fef2f2', text: '#b91c1c', dot: '#ef4444', label: 'Failed'    },
  pending:   { bg: '#f1f5f9', text: '#475569', dot: '#94a3b8', label: 'Pending'   },
};

// ─── Plan Gate overlay ────────────────────────────────────────────────────────
function PlanGate({ allowed, feature, description, requiredPlan = 'Pro', children }: {
  allowed: boolean; feature: string; description: string; requiredPlan?: string; children: React.ReactNode;
}) {
  const router = useRouter();
  if (allowed) return <>{children}</>;
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
      <div style={{ filter: 'blur(4px)', opacity: 0.25, pointerEvents: 'none', userSelect: 'none', maxHeight: 160, overflow: 'hidden' }}>{children}</div>
      <div style={{ padding: '28px 24px', textAlign: 'center', background: 'linear-gradient(180deg, rgba(248,250,255,0) 0%, #f0f4ff 100%)', borderTop: '1px solid #e2e8f0' }}>
        <div style={{ width: 48, height: 48, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', color: '#fff' }}>
          <Icons.Lock />
        </div>
        <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>{feature}</h3>
        <p style={{ margin: '0 0 4px', fontSize: 13, color: '#475569' }}>{description}</p>
        <p style={{ margin: '0 0 22px', fontSize: 12, color: '#94a3b8' }}>Available on <strong style={{ color: '#1a56db' }}>{requiredPlan}</strong> plan and above</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={() => router.push('/upgrade')}
            style={{ background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 22px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(26,86,219,0.3)' }}>
            Upgrade to {requiredPlan} →
          </button>
          <button onClick={() => router.push('/upgrade')}
            style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '10px 18px', fontSize: 13, fontWeight: 600, color: '#1a56db', cursor: 'pointer', fontFamily: 'inherit' }}>
            View plans
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── AI Advisor Panel ─────────────────────────────────────────────────────────
function AIAdvisorPanel({ shipmentId, token }: { shipmentId: string; token: string }) {
  const [advice, setAdvice] = useState<AIAdvice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runAdvisor() {
    setLoading(true); setError(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ai-compliance-advisor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ shipment_id: shipmentId }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error ?? 'AI advisor failed'); }
      setAdvice(await res.json());
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setLoading(false); }
  }

  const riskColor: Record<string, string> = { Low: '#16a34a', Medium: '#d97706', High: '#c2410c', Critical: '#b91c1c' };
  const riskBg:    Record<string, string> = { Low: '#f0fdf4', Medium: '#fffbeb', High: '#fff7ed', Critical: '#fef2f2' };
  const priorityColor = (p: string) => ({ Critical: '#ef4444', High: '#f97316', Medium: '#f59e0b', Low: '#1a56db' })[p] ?? '#1a56db';

  if (!advice) return (
    <div style={{ background: 'linear-gradient(135deg,#f0f6ff,#e8eeff)', border: '1px solid #bfdbfe', borderRadius: 16, padding: '22px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <div style={{ width: 40, height: 40, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><Icons.AI /></div>
        <div>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>AI Compliance Advisor</p>
          <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>Powered by Claude · Analyses all farm data, gives a personalised action plan</p>
        </div>
      </div>
      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#b91c1c', marginBottom: 12 }}>{error}</div>}
      <button onClick={runAdvisor} disabled={loading}
        style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, padding: '11px 20px', fontSize: 13, fontWeight: 700, cursor: loading ? 'wait' : 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(26,86,219,0.3)' }}>
        {loading ? <><Icons.Spin /> Analysing your shipment…</> : <><Icons.AI /> Run AI compliance analysis</>}
      </button>
    </div>
  );

  const col = riskColor[advice.risk_level] ?? '#d97706';
  const bg  = riskBg[advice.risk_level]   ?? '#fffbeb';

  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
      <div style={{ background: bg, borderBottom: `2px solid ${col}30`, padding: '16px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><Icons.AI /></div>
          <div>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>AI Compliance Advisor</p>
            <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>{advice.headline}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {[{ label: 'Risk', val: advice.risk_level }, { label: 'Score', val: `${advice.compliance_score}%` }].map(m => (
            <div key={m.label} style={{ background: '#fff', border: `1px solid ${col}30`, borderRadius: 10, padding: '6px 14px', textAlign: 'center' }}>
              <p style={{ margin: 0, fontSize: 9, color: col, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}>{m.label}</p>
              <p style={{ margin: 0, fontSize: 16, fontWeight: 800, color: col }}>{m.val}</p>
            </div>
          ))}
          <button onClick={() => setAdvice(null)} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 13px', fontSize: 12, color: '#64748b', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>Refresh</button>
        </div>
      </div>
      <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <p style={{ margin: 0, fontSize: 13, color: '#374151', lineHeight: 1.65, background: '#f8faff', borderRadius: 10, padding: '12px 16px', borderLeft: `3px solid ${col}` }}>{advice.summary}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '11px 16px', borderRadius: 10, background: advice.ready_to_file_dds ? '#f0fdf4' : '#fef2f2', border: `1px solid ${advice.ready_to_file_dds ? '#bbf7d0' : '#fecaca'}` }}>
          <span style={{ color: advice.ready_to_file_dds ? '#16a34a' : '#ef4444' }}>{advice.ready_to_file_dds ? <Icons.Ok /> : <Icons.Warn />}</span>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: advice.ready_to_file_dds ? '#15803d' : '#b91c1c' }}>
            {advice.ready_to_file_dds ? 'Ready to file DDS — all compliance checks passed' : 'Not yet ready to file DDS — resolve blocking issues first'}
          </p>
        </div>
        {advice.action_items.length > 0 && (
          <div>
            <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Action items</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {advice.action_items.map((a, i) => (
                <div key={i} style={{ background: '#f8faff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 16px', borderLeft: `3px solid ${priorityColor(a.priority)}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{a.title}</p>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0, marginLeft: 10 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, background: `${priorityColor(a.priority)}15`, color: priorityColor(a.priority), padding: '2px 8px', borderRadius: 8 }}>{a.priority}</span>
                      <span style={{ fontSize: 10, color: '#94a3b8', background: '#f1f5f9', padding: '2px 8px', borderRadius: 8 }}>{a.deadline}</span>
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: '#64748b', lineHeight: 1.55 }}>{a.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {advice.blocking_issues.length > 0 && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px' }}>
              <p style={{ margin: '0 0 8px', fontSize: 10, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Blocking issues</p>
              <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {advice.blocking_issues.map((b, i) => <li key={i} style={{ fontSize: 12, color: '#7f1d1d', lineHeight: 1.5 }}>{b}</li>)}
              </ul>
            </div>
          )}
          {advice.positive_signals.length > 0 && (
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px' }}>
              <p style={{ margin: '0 0 8px', fontSize: 10, fontWeight: 700, color: '#15803d', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Positive signals</p>
              <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {advice.positive_signals.map((p, i) => <li key={i} style={{ fontSize: 12, color: '#14532d', lineHeight: 1.5 }}>{p}</li>)}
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
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/generate-certificate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ shipment_id: shipmentId }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error ?? 'Generation failed'); }
      const data = await res.json();
      if (data.cert_url) { setCertUrl(data.cert_url); onGenerated(data.cert_url); }
      else throw new Error('No certificate URL returned');
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '20px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div style={{ width: 40, height: 40, background: 'linear-gradient(135deg,#059669,#10b981)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><Icons.Cert /></div>
        <div>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Compliance Certificate</p>
          <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>Branded PDF with QR code · Share with EU buyer for verification</p>
        </div>
      </div>
      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#b91c1c', marginBottom: 12 }}>{error}</div>}
      {certUrl ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <a href={certUrl} target="_blank" rel="noopener noreferrer"
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', border: 'none', borderRadius: 10, padding: '11px 18px', fontSize: 13, fontWeight: 700, cursor: 'pointer', textDecoration: 'none', boxShadow: '0 2px 12px rgba(5,150,105,0.3)' }}>
            <Icons.DL /> Download Certificate PDF
          </a>
          <button onClick={generateCert} disabled={loading}
            style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '11px 16px', fontSize: 12, color: '#64748b', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>
            {loading ? <Icons.SpinB /> : '↻ Regenerate'}
          </button>
        </div>
      ) : (
        <button onClick={generateCert} disabled={loading}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', border: 'none', borderRadius: 10, padding: '11px 18px', fontSize: 13, fontWeight: 700, cursor: loading ? 'wait' : 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(5,150,105,0.25)' }}>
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
  const [token, setToken]         = useState('');
  const [fetching, setFetching]   = useState(true);
  const [activeTab, setActiveTab] = useState<'farmers' | 'advisor' | 'certificate'>('farmers');
  const [runningChecks, setRunningChecks] = useState(false);
  const [ddsCount, setDdsCount]   = useState(0);

  // ── Plan gates — read from actual plan_limits table ────────────────────────
  const plan = user?.plan ?? 'Free';
  const canUseAIAdvisor = plan === 'Pro' || plan === 'Enterprise';
  const canGenerateCert = plan !== 'Free';

  useEffect(() => { if (!loading && !user) router.push('/'); }, [user, loading, router]);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setFetching(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      setToken(session?.access_token ?? '');

      const [shipRes, farmRes, ddsRes] = await Promise.all([
        supabase.from('shipments').select('*').eq('id', shipmentId).eq('user_id', user.id).is('deleted_at', null).single(),
        supabase.from('shipment_farmers').select('*').eq('shipment_id', shipmentId).is('deleted_at', null).order('farmer_name'),
        supabase.from('dds_submissions').select('id', { count: 'exact', head: true }).eq('shipment_id', shipmentId).is('deleted_at', null),
      ]);

      if (shipRes.data) setShipment(shipRes.data as ShipmentDetail);
      setFarmers((farmRes.data ?? []) as Farmer[]);
      setDdsCount(ddsRes.count ?? 0);
    } catch (e) { console.error(e); }
    finally { setFetching(false); }
  }, [user?.id, shipmentId]);

  useEffect(() => { loadData(); }, [loadData]);

  async function runSatelliteChecks(force = false) {
    setRunningChecks(true);
    try {
      await supabase.rpc('trigger_shipment_satellite_checks', {
        p_shipment_id: shipmentId,
        p_user_id: user!.id,
      });
      await loadData();
    } catch (e) { console.error(e); }
    finally { setRunningChecks(false); }
  }

  if (loading || fetching) return (
    <div style={{ minHeight: '100vh', background: '#f8faff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 36, height: 36, border: '3px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', margin: '0 auto 10px' }} />
        <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Loading shipment…</p>
      </div>
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user || !shipment) return (
    <div style={{ minHeight: '100vh', background: '#f8faff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#64748b', fontFamily: 'inherit' }}>
      Shipment not found. <button onClick={() => router.push('/shipments/list')} style={{ marginLeft: 8, color: '#1a56db', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>← Back</button>
    </div>
  );

  const compliant = farmers.filter(f => f.satellite_status === 'compliant').length;
  const atRisk    = farmers.filter(f => f.satellite_status === 'risk').length;
  const pending   = farmers.filter(f => f.satellite_status === 'pending').length;
  const failed    = farmers.filter(f => f.satellite_status === 'failed').length;
  const pct = farmers.length > 0 ? Math.round((compliant / farmers.length) * 100) : 0;
  const pctColor = pct === 100 ? '#22c55e' : pct >= 80 ? '#1a56db' : '#f97316';

  const STATUS_STYLE: Record<string, { bg: string; text: string; border: string }> = {
    draft:      { bg: '#f1f5f9', text: '#475569', border: '#e2e8f0' },
    processing: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
    completed:  { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
    paid:       { bg: '#f5f3ff', text: '#6d28d9', border: '#e9d5ff' },
  };
  const sc = STATUS_STYLE[shipment.status] ?? STATUS_STYLE.draft;

  const TABS = [
    { key: 'farmers',     label: `Farmers (${farmers.length})`, icon: <Icons.Farm />, locked: false },
    { key: 'advisor',     label: 'AI Advisor',                   icon: <Icons.AI />,   locked: !canUseAIAdvisor },
    { key: 'certificate', label: 'Certificate',                  icon: <Icons.Cert />, locked: !canGenerateCert },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#f8faff', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Sticky header ────────────────────────────────────────────────────── */}
      <header style={{ height: 64, background: '#fff', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 12, padding: '0 32px', position: 'sticky', top: 0, zIndex: 30, boxShadow: '0 1px 6px rgba(15,23,42,0.06)' }}>
        <button onClick={() => router.push('/shipments/list')}
          style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 9, padding: '7px 12px', fontSize: 12, color: '#475569', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, flexShrink: 0 }}>
          <Icons.Back /> Shipments
        </button>
        <svg width="5" height="5" viewBox="0 0 5 5" fill="#cbd5e1"><circle cx="2.5" cy="2.5" r="2.5"/></svg>
        <h1 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#0f172a', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{shipment.shipment_name}</h1>
        <span style={{ fontSize: 11, fontWeight: 700, background: sc.bg, color: sc.text, border: `1px solid ${sc.border}`, padding: '4px 12px', borderRadius: 100, textTransform: 'capitalize', flexShrink: 0 }}>{shipment.status}</span>

        {/* Header action buttons */}
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <button onClick={() => runSatelliteChecks()}
            disabled={runningChecks}
            style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#f8faff', border: '1.5px solid #bfdbfe', borderRadius: 9, padding: '8px 14px', fontSize: 12, fontWeight: 600, color: '#1a56db', cursor: runningChecks ? 'wait' : 'pointer', fontFamily: 'inherit' }}>
            {runningChecks ? <Icons.SpinB /> : <Icons.Sat />}
            {runningChecks ? 'Running…' : 'Satellite Check'}
          </button>
          <button onClick={() => router.push(`/shipments/${shipmentId}/farmers/add`)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#f8faff', border: '1.5px solid #e2e8f0', borderRadius: 9, padding: '8px 14px', fontSize: 12, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}>
            <Icons.Plus /> Add Farmer
          </button>
        </div>
      </header>

      <div style={{ padding: '20px 32px', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 1280 }}>

        {/* ── Hero strip: metrics + Generate DDS CTA ─────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 18, padding: '22px 26px', boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>{shipment.shipment_name}</h2>
                <span style={{ fontSize: 11, fontWeight: 700, background: sc.bg, color: sc.text, border: `1px solid ${sc.border}`, padding: '3px 10px', borderRadius: 100, textTransform: 'capitalize' }}>{shipment.status}</span>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
                {shipment.product_type} → {shipment.destination_country}
                &nbsp;·&nbsp;{farmers.length} farmer{farmers.length !== 1 ? 's' : ''}
                &nbsp;·&nbsp;{Number(shipment.total_land_area || 0).toFixed(1)} ha
                &nbsp;·&nbsp;Created {new Date(shipment.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>

            {/* PRIMARY CTA: Generate DDS */}
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              {ddsCount > 0 && (
                <button onClick={() => router.push('/dds')}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 16px', background: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: 11, fontSize: 13, fontWeight: 700, color: '#15803d', cursor: 'pointer', fontFamily: 'inherit' }}>
                  <Icons.File /> {ddsCount} DDS {ddsCount === 1 ? 'submission' : 'submissions'}
                </button>
              )}
              <button onClick={() => router.push(`/dds/new?shipment_id=${shipmentId}`)}
                style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '11px 20px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 11, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 16px rgba(26,86,219,0.38)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; }}>
                <Icons.File /> Generate DDS for TRACES NT
              </button>
            </div>
          </div>

          {/* 4-stat mini row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 18 }}>
            {[
              { label: 'Compliant', val: compliant, color: '#16a34a', bg: '#f0fdf4' },
              { label: 'At Risk',   val: atRisk,    color: '#c2410c', bg: '#fff7ed' },
              { label: 'Pending',   val: pending,   color: '#64748b', bg: '#f1f5f9' },
              { label: 'Failed',    val: failed,    color: '#b91c1c', bg: '#fef2f2' },
            ].map(m => (
              <div key={m.label} style={{ background: m.bg, borderRadius: 12, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 22, fontWeight: 800, color: m.color, lineHeight: 1 }}>{m.val}</span>
                <span style={{ fontSize: 11, color: m.color, fontWeight: 600 }}>{m.label}</span>
              </div>
            ))}
          </div>

          {/* Compliance progress bar */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>Overall compliance</span>
              <span style={{ fontSize: 14, fontWeight: 800, color: pctColor }}>{pct}%</span>
            </div>
            <div style={{ height: 10, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${pct}%`, background: pct === 100 ? '#22c55e' : pct >= 80 ? '#1a56db' : '#f97316', borderRadius: 99, transition: 'width 0.7s ease' }} />
            </div>
            {farmers.length === 0 && (
              <p style={{ fontSize: 12, color: '#d97706', margin: '8px 0 0', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Icons.Warn /> No farmers added yet. Add farmers to calculate compliance.
              </p>
            )}
            {pending > 0 && (
              <p style={{ fontSize: 12, color: '#1a56db', margin: '8px 0 0', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Icons.Sat /> {pending} farm{pending !== 1 ? 's' : ''} pending satellite check — click "Satellite Check" to run.
              </p>
            )}
          </div>
        </div>

        {/* ── Tab navigation ────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', gap: 2, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 4, width: 'fit-content' }}>
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key as typeof activeTab)}
              style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 18px', borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: activeTab === tab.key ? 700 : 500, background: activeTab === tab.key ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : 'transparent', color: activeTab === tab.key ? '#fff' : '#64748b', transition: 'all 0.15s', boxShadow: activeTab === tab.key ? '0 2px 10px rgba(26,86,219,0.25)' : 'none', fontFamily: 'inherit' }}>
              {tab.icon} {tab.label}
              {tab.locked && <span style={{ fontSize: 10, opacity: 0.8 }}>🔒</span>}
            </button>
          ))}
        </div>

        {/* ── Tab: Farmers ─────────────────────────────────────────────────── */}
        {activeTab === 'farmers' && (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ padding: '14px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Farm plots</p>
              <button onClick={() => router.push(`/shipments/${shipmentId}/farmers/add`)}
                style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#1a56db', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700 }}>
                <Icons.Plus /> Add farmer
              </button>
            </div>

            {farmers.length === 0 ? (
              <div style={{ padding: '48px 24px', textAlign: 'center' }}>
                <div style={{ width: 56, height: 56, background: '#f1f5f9', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: '#94a3b8' }}><Icons.Farm /></div>
                <p style={{ fontSize: 15, fontWeight: 700, color: '#374151', margin: '0 0 6px' }}>No farmers yet</p>
                <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 20px', lineHeight: 1.6 }}>Add farmers individually or upload a CSV with GPS coordinates</p>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                  <button onClick={() => router.push(`/shipments/${shipmentId}/farmers/add`)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 18px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}><Icons.Plus /> Add farmer</button>
                  <button onClick={() => router.push('/shipments')} style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '10px 16px', fontSize: 13, fontWeight: 600, color: '#1a56db', cursor: 'pointer', fontFamily: 'inherit' }}>Upload CSV</button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr 80px 80px 110px', padding: '10px 22px', background: '#f8faff', borderBottom: '1px solid #e2e8f0', gap: 8 }}>
                  {['Farmer', 'Location', 'GPS', 'Area', 'Crop', 'Satellite'].map(h => (
                    <span key={h} style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{h}</span>
                  ))}
                </div>
                {farmers.map(f => {
                  const sc = SAT[f.satellite_status] ?? SAT.pending;
                  return (
                    <div key={f.id}
                      style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr 80px 80px 110px', padding: '12px 22px', gap: 8, borderBottom: '1px solid #f8faff', alignItems: 'center', transition: 'background 0.1s' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#f8faff'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.farmer_name}</p>
                        {f.certification && <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>{f.certification}</p>}
                      </div>
                      <span style={{ fontSize: 12, color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}
                      </span>
                      <span style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'monospace' }}>
                        {f.gps_latitude?.toFixed(4)}, {f.gps_longitude?.toFixed(4)}
                      </span>
                      <span style={{ fontSize: 12, color: '#475569' }}>{f.land_area_hectares} ha</span>
                      <span style={{ fontSize: 11, color: '#475569' }}>{f.crop_type || '—'}</span>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: sc.bg, padding: '4px 10px', borderRadius: 20 }}>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: sc.dot, flexShrink: 0 }} />
                        <span style={{ fontSize: 11, fontWeight: 700, color: sc.text }}>{sc.label}</span>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}

        {/* ── Tab: AI Advisor ───────────────────────────────────────────────── */}
        {activeTab === 'advisor' && token && (
          <PlanGate
            allowed={canUseAIAdvisor}
            feature="AI Compliance Advisor"
            description="Analyse your shipment with Claude AI — get a personalised action plan, risk score, and step-by-step instructions for full EUDR compliance."
            requiredPlan="Pro">
            <AIAdvisorPanel shipmentId={shipmentId} token={token} />
          </PlanGate>
        )}

        {/* ── Tab: Certificate ─────────────────────────────────────────────── */}
        {activeTab === 'certificate' && token && (
          <PlanGate
            allowed={canGenerateCert}
            feature="Compliance Certificate"
            description="Generate a branded PDF certificate with QR code — share with EU buyers as proof of EUDR compliance."
            requiredPlan="Basic">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <CertificatePanel
                shipmentId={shipmentId}
                token={token}
                existingUrl={shipment.pdf_url}
                onGenerated={url => setShipment(s => s ? { ...s, pdf_url: url } : s)}
              />
              <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '18px 22px' }}>
                <p style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#0f172a' }}>What&apos;s included in the certificate</p>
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
                    <div key={item} style={{ fontSize: 12, color: '#374151', display: 'flex', alignItems: 'center', gap: 6, padding: '4px 0' }}>{item}</div>
                  ))}
                </div>
                <div style={{ marginTop: 14, padding: '10px 14px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, fontSize: 12, color: '#92400e', display: 'flex', alignItems: 'flex-start', gap: 7 }}>
                  <Icons.Warn />
                  This certificate supports your due diligence but does not replace filing a DDS in EU TRACES NT. Use the "Generate DDS" button above to create your TRACES NT XML.
                </div>
              </div>
            </div>
          </PlanGate>
        )}

      </div>

      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
}
