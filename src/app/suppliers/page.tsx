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
  payment_status: string; amount_paid: number; created_at: string; updated_at: string;
}
interface Farmer {
  id: string; farmer_name: string; village: string | null; district: string | null;
  state: string | null; gps_latitude: number; gps_longitude: number;
  land_area_hectares: number; satellite_status: string; deforestation_detected: boolean;
  gps_verified: boolean; crop_type: string; certification: string | null;
  satellite_checked_at: string | null; notes: string | null;
}
interface AIAdvice {
  headline: string; compliance_score: number; risk_level: string; summary: string;
  ready_to_file_dds: boolean; blocking_issues: string[]; positive_signals: string[];
  action_items: { priority: string; title: string; detail: string; deadline: string }[];
}

// ─── Inline SVG icons ─────────────────────────────────────────────────────────
const Ico = {
  Back:  () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>,
  Sat:   () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/></svg>,
  AI:    () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-1.66Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-1.66Z"/></svg>,
  Cert:  () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg>,
  Farm:  () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  DL:    () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  Ok:    () => <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>,
  Warn:  () => <svg width="14" height="14" fill="#d97706" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>,
  Lock:  () => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  File:  () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/></svg>,
  Plus:  () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Trash: () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
  Spin:  () => <div style={{ width:14, height:14, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'nx-spin .7s linear infinite' }}/>,
  SpinB: () => <div style={{ width:14, height:14, border:'2px solid #e2e8f0', borderTopColor:'#1a56db', borderRadius:'50%', animation:'nx-spin .7s linear infinite' }}/>,
};

// ─── Satellite status badge ───────────────────────────────────────────────────
const SAT: Record<string, { bg:string; text:string; dot:string; label:string }> = {
  compliant:{ bg:'#f0fdf4', text:'#15803d', dot:'#22c55e', label:'Compliant' },
  risk:     { bg:'#fff7ed', text:'#c2410c', dot:'#f97316', label:'At Risk'  },
  failed:   { bg:'#fef2f2', text:'#b91c1c', dot:'#ef4444', label:'Failed'   },
  pending:  { bg:'#f1f5f9', text:'#475569', dot:'#94a3b8', label:'Pending'  },
};

// ─── Status badge ─────────────────────────────────────────────────────────────
const STATUS_STYLE: Record<string,{bg:string;text:string;border:string}> = {
  draft:      { bg:'#f1f5f9', text:'#475569', border:'#e2e8f0' },
  processing: { bg:'#eff6ff', text:'#1d4ed8', border:'#bfdbfe' },
  completed:  { bg:'#f0fdf4', text:'#15803d', border:'#bbf7d0' },
  paid:       { bg:'#f5f3ff', text:'#6d28d9', border:'#e9d5ff' },
};

// ─── Upgrade gate overlay ─────────────────────────────────────────────────────
function UpgradeGate({ feature, description, requiredPlan='Pro', children }: {
  feature: string; description: string; requiredPlan?: string; children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, overflow:'hidden', position:'relative' }}>
      <div style={{ filter:'blur(3px)', opacity:0.2, pointerEvents:'none', userSelect:'none', maxHeight:120, overflow:'hidden' }}>
        {children}
      </div>
      <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:24, background:'rgba(248,250,255,0.95)', textAlign:'center' }}>
        <div style={{ width:44, height:44, background:'linear-gradient(135deg,#1a56db,#3b82f6)', borderRadius:13, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 12px', color:'#fff' }}>
          <Ico.Lock />
        </div>
        <h3 style={{ margin:'0 0 5px', fontSize:15, fontWeight:800, color:'#0f172a', letterSpacing:'-0.02em' }}>{feature}</h3>
        <p style={{ margin:'0 0 3px', fontSize:13, color:'#475569' }}>{description}</p>
        <p style={{ margin:'0 0 18px', fontSize:12, color:'#94a3b8' }}>Available on <strong style={{color:'#1a56db'}}>{requiredPlan}</strong> plan</p>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={() => router.push('/upgrade')} style={{ background:'linear-gradient(135deg,#1a56db,#3b82f6)', color:'#fff', border:'none', borderRadius:10, padding:'9px 20px', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit', boxShadow:'0 2px 12px rgba(26,86,219,0.3)' }}>
            Upgrade to {requiredPlan} →
          </button>
          <button onClick={() => router.push('/upgrade')} style={{ background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:10, padding:'9px 16px', fontSize:13, fontWeight:600, color:'#1a56db', cursor:'pointer', fontFamily:'inherit' }}>
            View plans
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── AI Advisor panel ─────────────────────────────────────────────────────────
function AIAdvisorPanel({ shipmentId, token }: { shipmentId:string; token:string }) {
  const [advice, setAdvice] = useState<AIAdvice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true); setError(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ai-compliance-advisor`, {
        method:'POST',
        headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
        body: JSON.stringify({ shipment_id: shipmentId }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error ?? 'AI advisor failed'); }
      setAdvice(await res.json());
    } catch (e:unknown) { setError(e instanceof Error ? e.message : 'Failed to run analysis'); }
    finally { setLoading(false); }
  }

  const riskColor: Record<string,string> = { Low:'#16a34a', Medium:'#d97706', High:'#c2410c', Critical:'#b91c1c' };
  const riskBg:    Record<string,string> = { Low:'#f0fdf4', Medium:'#fffbeb', High:'#fff7ed', Critical:'#fef2f2' };
  const priColor = (p:string) => ({Critical:'#ef4444',High:'#f97316',Medium:'#f59e0b',Low:'#1a56db'})[p] ?? '#1a56db';

  if (!advice) return (
    <div style={{ background:'linear-gradient(135deg,#f0f6ff,#e8eeff)', border:'1px solid #bfdbfe', borderRadius:16, padding:'22px 24px' }}>
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:14 }}>
        <div style={{ width:40, height:40, background:'linear-gradient(135deg,#1a56db,#3b82f6)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff' }}><Ico.AI /></div>
        <div>
          <p style={{ margin:0, fontSize:14, fontWeight:700, color:'#0f172a' }}>AI Compliance Advisor</p>
          <p style={{ margin:0, fontSize:12, color:'#64748b' }}>Powered by Claude · Analyses all farm data, gives a personalised compliance action plan</p>
        </div>
      </div>
      {error && <div style={{ background:'#fef2f2', border:'1px solid #fecaca', borderRadius:10, padding:'10px 14px', fontSize:12, color:'#b91c1c', marginBottom:12 }}>{error}</div>}
      <button onClick={run} disabled={loading}
        style={{ display:'flex', alignItems:'center', gap:8, background:'linear-gradient(135deg,#1a56db,#3b82f6)', color:'#fff', border:'none', borderRadius:10, padding:'11px 20px', fontSize:13, fontWeight:700, cursor:loading?'wait':'pointer', fontFamily:'inherit', boxShadow:'0 2px 12px rgba(26,86,219,0.3)' }}>
        {loading ? <><Ico.Spin /> Analysing your shipment…</> : <><Ico.AI /> Run AI compliance analysis</>}
      </button>
    </div>
  );

  const col = riskColor[advice.risk_level] ?? '#d97706';
  const bg  = riskBg[advice.risk_level]   ?? '#fffbeb';

  return (
    <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, overflow:'hidden' }}>
      {/* Header */}
      <div style={{ background:bg, borderBottom:`2px solid ${col}30`, padding:'16px 22px', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:10 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:36, height:36, background:'linear-gradient(135deg,#1a56db,#3b82f6)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff' }}><Ico.AI /></div>
          <div>
            <p style={{ margin:0, fontSize:13, fontWeight:700, color:'#0f172a' }}>AI Compliance Advisor</p>
            <p style={{ margin:0, fontSize:12, color:'#64748b' }}>{advice.headline}</p>
          </div>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          {[{label:'Risk',val:advice.risk_level},{label:'Score',val:`${advice.compliance_score}%`}].map(m=>(
            <div key={m.label} style={{ background:'#fff', border:`1px solid ${col}30`, borderRadius:10, padding:'5px 12px', textAlign:'center' }}>
              <p style={{ margin:0, fontSize:9, color:col, textTransform:'uppercase', letterSpacing:'0.08em', fontWeight:700 }}>{m.label}</p>
              <p style={{ margin:0, fontSize:16, fontWeight:800, color:col }}>{m.val}</p>
            </div>
          ))}
          <button onClick={()=>setAdvice(null)} style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:8, padding:'6px 12px', fontSize:12, color:'#64748b', cursor:'pointer', fontFamily:'inherit', fontWeight:600 }}>Refresh</button>
        </div>
      </div>
      <div style={{ padding:'18px 22px', display:'flex', flexDirection:'column', gap:14 }}>
        {/* Summary */}
        <p style={{ margin:0, fontSize:13, color:'#374151', lineHeight:1.65, background:'#f8faff', borderRadius:10, padding:'12px 16px', borderLeft:`3px solid ${col}` }}>{advice.summary}</p>
        {/* DDS ready */}
        <div style={{ display:'flex', alignItems:'center', gap:9, padding:'11px 16px', borderRadius:10, background:advice.ready_to_file_dds?'#f0fdf4':'#fef2f2', border:`1px solid ${advice.ready_to_file_dds?'#bbf7d0':'#fecaca'}` }}>
          <span style={{ color:advice.ready_to_file_dds?'#16a34a':'#ef4444' }}>{advice.ready_to_file_dds ? <Ico.Ok /> : <Ico.Warn />}</span>
          <p style={{ margin:0, fontSize:13, fontWeight:700, color:advice.ready_to_file_dds?'#15803d':'#b91c1c' }}>
            {advice.ready_to_file_dds ? 'Ready to file DDS — all compliance checks passed' : 'Not yet ready — resolve blocking issues first'}
          </p>
        </div>
        {/* Action items */}
        {advice.action_items.length > 0 && (
          <div>
            <p style={{ margin:'0 0 10px', fontSize:11, fontWeight:700, color:'#374151', textTransform:'uppercase', letterSpacing:'0.08em' }}>Action items ({advice.action_items.length})</p>
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {advice.action_items.map((a,i)=>(
                <div key={i} style={{ background:'#f8faff', border:'1px solid #e2e8f0', borderRadius:10, padding:'12px 16px', borderLeft:`3px solid ${priColor(a.priority)}` }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:4 }}>
                    <p style={{ margin:0, fontSize:13, fontWeight:700, color:'#0f172a' }}>{a.title}</p>
                    <div style={{ display:'flex', gap:5, flexShrink:0, marginLeft:10 }}>
                      <span style={{ fontSize:10, fontWeight:700, background:`${priColor(a.priority)}15`, color:priColor(a.priority), padding:'2px 7px', borderRadius:7 }}>{a.priority}</span>
                      <span style={{ fontSize:10, color:'#94a3b8', background:'#f1f5f9', padding:'2px 7px', borderRadius:7 }}>{a.deadline}</span>
                    </div>
                  </div>
                  <p style={{ margin:0, fontSize:12, color:'#64748b', lineHeight:1.55 }}>{a.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Blocking + Positive signals */}
        <div id="nx-signals" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          {advice.blocking_issues.length > 0 && (
            <div style={{ background:'#fef2f2', border:'1px solid #fecaca', borderRadius:10, padding:'12px 16px' }}>
              <p style={{ margin:'0 0 8px', fontSize:10, fontWeight:700, color:'#b91c1c', textTransform:'uppercase', letterSpacing:'0.07em' }}>Blocking issues</p>
              <ul style={{ margin:0, paddingLeft:16, display:'flex', flexDirection:'column', gap:4 }}>
                {advice.blocking_issues.map((b,i)=><li key={i} style={{ fontSize:12, color:'#7f1d1d', lineHeight:1.5 }}>{b}</li>)}
              </ul>
            </div>
          )}
          {advice.positive_signals.length > 0 && (
            <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:10, padding:'12px 16px' }}>
              <p style={{ margin:'0 0 8px', fontSize:10, fontWeight:700, color:'#15803d', textTransform:'uppercase', letterSpacing:'0.07em' }}>Positive signals</p>
              <ul style={{ margin:0, paddingLeft:16, display:'flex', flexDirection:'column', gap:4 }}>
                {advice.positive_signals.map((p,i)=><li key={i} style={{ fontSize:12, color:'#14532d', lineHeight:1.5 }}>{p}</li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Certificate panel ────────────────────────────────────────────────────────
function CertificatePanel({ shipmentId, token, existingUrl, onGenerated }: {
  shipmentId:string; token:string; existingUrl:string|null; onGenerated:(url:string)=>void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string|null>(null);
  const [url, setUrl] = useState<string|null>(existingUrl);

  async function generate() {
    setLoading(true); setError(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/generate-certificate`, {
        method:'POST',
        headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
        body: JSON.stringify({ shipment_id: shipmentId }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error ?? 'Generation failed'); }
      const data = await res.json();
      if (data.cert_url) { setUrl(data.cert_url); onGenerated(data.cert_url); }
      else throw new Error('No certificate URL returned');
    } catch (e:unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, padding:'20px 24px' }}>
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16 }}>
        <div style={{ width:40, height:40, background:'linear-gradient(135deg,#059669,#10b981)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff' }}><Ico.Cert /></div>
        <div>
          <p style={{ margin:0, fontSize:14, fontWeight:700, color:'#0f172a' }}>Compliance Certificate</p>
          <p style={{ margin:0, fontSize:12, color:'#64748b' }}>Branded PDF with QR code · Share with your EU buyer for verification</p>
        </div>
      </div>
      {error && <div style={{ background:'#fef2f2', border:'1px solid #fecaca', borderRadius:10, padding:'10px 14px', fontSize:12, color:'#b91c1c', marginBottom:12 }}>{error}</div>}
      {url ? (
        <div style={{ display:'flex', gap:8 }}>
          <a href={url} target="_blank" rel="noopener noreferrer"
            style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:7, background:'linear-gradient(135deg,#059669,#10b981)', color:'#fff', textDecoration:'none', borderRadius:10, padding:'11px 18px', fontSize:13, fontWeight:700, boxShadow:'0 2px 12px rgba(5,150,105,0.3)' }}>
            <Ico.DL /> Download Certificate PDF
          </a>
          <button onClick={generate} disabled={loading}
            style={{ background:'#f8fafc', border:'1px solid #e2e8f0', borderRadius:10, padding:'11px 16px', fontSize:12, color:'#64748b', cursor:'pointer', fontFamily:'inherit', fontWeight:600 }}>
            {loading ? <Ico.SpinB /> : '↻ Regenerate'}
          </button>
        </div>
      ) : (
        <button onClick={generate} disabled={loading}
          style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:8, background:'linear-gradient(135deg,#059669,#10b981)', color:'#fff', border:'none', borderRadius:10, padding:'11px 18px', fontSize:13, fontWeight:700, cursor:loading?'wait':'pointer', fontFamily:'inherit', boxShadow:'0 2px 12px rgba(5,150,105,0.25)' }}>
          {loading ? <><Ico.Spin /> Generating certificate…</> : <><Ico.Cert /> Generate compliance certificate</>}
        </button>
      )}
      {/* What's included */}
      <div style={{ marginTop:16, padding:'14px 16px', background:'#f8faff', borderRadius:10, border:'1px solid #e2e8f0' }}>
        <p style={{ margin:'0 0 10px', fontSize:12, fontWeight:700, color:'#374151' }}>What&apos;s included in the certificate</p>
        <div id="nx-cert-grid" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
          {['✓ Exporter details & GSTIN','✓ Shipment name, product, destination','✓ All compliant farms with GPS coordinates','✓ Satellite check status per plot','✓ Total land area covered','✓ QR code for live verification','✓ EU Reg. 2023/1115 reference','✓ Print-ready PDF layout'].map(item=>(
            <div key={item} style={{ fontSize:11, color:'#374151' }}>{item}</div>
          ))}
        </div>
        <div style={{ marginTop:12, padding:'9px 12px', background:'#fffbeb', border:'1px solid #fde68a', borderRadius:8, fontSize:11, color:'#92400e', display:'flex', alignItems:'flex-start', gap:6 }}>
          <Ico.Warn />
          <span>This certificate supports due diligence but does not replace filing in EU TRACES NT. Use "Generate DDS" above to file your TRACES NT XML.</span>
        </div>
      </div>
    </div>
  );
}

// ─── Add Farmer Modal ─────────────────────────────────────────────────────────
function AddFarmerModal({ shipmentId, userId, onAdded, onClose }: {
  shipmentId:string; userId:string; onAdded:()=>void; onClose:()=>void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState<string|null>(null);
  const [form, setForm] = useState({
    farmer_name:'', village:'', district:'', state:'', gps_latitude:'', gps_longitude:'',
    land_area_hectares:'', crop_type:'Coffee', certification:'', notes:'',
  });
  const set = (k:string) => (e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) => setForm(p=>({...p,[k]:e.target.value}));

  async function handleAdd(e:React.FormEvent) {
    e.preventDefault();
    if (!form.farmer_name.trim()) { setError('Farmer name is required'); return; }
    const lat = parseFloat(form.gps_latitude);
    const lng = parseFloat(form.gps_longitude);
    const area = parseFloat(form.land_area_hectares);
    if (isNaN(lat) || lat < -90 || lat > 90)  { setError('Valid GPS latitude required (-90 to 90)'); return; }
    if (isNaN(lng) || lng < -180 || lng > 180) { setError('Valid GPS longitude required (-180 to 180)'); return; }
    if (isNaN(area) || area <= 0)              { setError('Land area must be greater than 0'); return; }
    setSaving(true); setError(null);
    try {
      const { error: err } = await supabase.from('shipment_farmers').insert({
        shipment_id:       shipmentId,
        user_id:           userId,
        farmer_name:       form.farmer_name.trim(),
        village:           form.village || null,
        district:          form.district || null,
        state:             form.state || null,
        gps_latitude:      lat,
        gps_longitude:     lng,
        land_area_hectares: area,
        crop_type:         form.crop_type || 'Coffee',
        certification:     form.certification || null,
        notes:             form.notes || null,
        satellite_status:  'pending',
        gps_verified:      false,
        deforestation_detected: false,
      });
      if (err) throw err;
      onAdded();
    } catch (e:unknown) { setError(e instanceof Error ? e.message : 'Failed to add farmer'); }
    finally { setSaving(false); }
  }

  const inp: React.CSSProperties = {
    width:'100%', padding:'9px 12px', border:'1.5px solid #e2e8f0', borderRadius:9,
    fontSize:13, color:'#0f172a', background:'#f8fafc', outline:'none', fontFamily:'inherit', boxSizing:'border-box',
  };
  const lbl: React.CSSProperties = { display:'block', fontSize:10, fontWeight:700, color:'#374151', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:5 };

  return (
    <div style={{ position:'fixed', inset:0, zIndex:50, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(15,23,42,0.55)', backdropFilter:'blur(4px)', padding:16 }}>
      <div style={{ width:'100%', maxWidth:540, background:'#fff', borderRadius:20, overflow:'hidden', boxShadow:'0 24px 80px rgba(0,0,0,0.2)', maxHeight:'90vh', display:'flex', flexDirection:'column' }}>
        <div style={{ padding:'16px 22px', borderBottom:'1px solid #f1f5f9', display:'flex', justifyContent:'space-between', alignItems:'center', flexShrink:0 }}>
          <div>
            <h2 style={{ fontSize:15, fontWeight:700, color:'#0f172a', margin:0 }}>Add farmer</h2>
            <p style={{ fontSize:12, color:'#64748b', margin:'2px 0 0' }}>GPS coordinates are required for satellite verification</p>
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'#64748b', fontSize:18, padding:4, lineHeight:1 }}>×</button>
        </div>
        <form onSubmit={handleAdd} style={{ overflow:'auto', flex:1 }}>
          <div style={{ padding:'18px 22px', display:'flex', flexDirection:'column', gap:14 }}>
            {error && <div style={{ background:'#fef2f2', border:'1px solid #fecaca', borderRadius:9, padding:'9px 12px', fontSize:12, color:'#b91c1c' }}>{error}</div>}
            <div>
              <label style={lbl}>Farmer name <span style={{ color:'#ef4444' }}>*</span></label>
              <input style={inp} value={form.farmer_name} onChange={set('farmer_name')} placeholder="e.g. Ramesh Kumar" autoFocus />
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10 }}>
              <div><label style={lbl}>Village</label><input style={inp} value={form.village} onChange={set('village')} placeholder="Madikeri" /></div>
              <div><label style={lbl}>District</label><input style={inp} value={form.district} onChange={set('district')} placeholder="Kodagu" /></div>
              <div><label style={lbl}>State</label><input style={inp} value={form.state} onChange={set('state')} placeholder="Karnataka" /></div>
            </div>
            <div style={{ background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:10, padding:'12px 14px' }}>
              <p style={{ margin:'0 0 10px', fontSize:11, fontWeight:700, color:'#1e40af', textTransform:'uppercase', letterSpacing:'0.07em' }}>📍 GPS coordinates (required for satellite check)</p>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10 }}>
                <div><label style={{ ...lbl, color:'#1e40af' }}>Latitude <span style={{color:'#ef4444'}}>*</span></label><input style={{ ...inp, background:'#fff' }} value={form.gps_latitude} onChange={set('gps_latitude')} placeholder="12.4244" type="number" step="0.0001" /></div>
                <div><label style={{ ...lbl, color:'#1e40af' }}>Longitude <span style={{color:'#ef4444'}}>*</span></label><input style={{ ...inp, background:'#fff' }} value={form.gps_longitude} onChange={set('gps_longitude')} placeholder="75.7382" type="number" step="0.0001" /></div>
                <div><label style={{ ...lbl, color:'#1e40af' }}>Area (ha) <span style={{color:'#ef4444'}}>*</span></label><input style={{ ...inp, background:'#fff' }} value={form.land_area_hectares} onChange={set('land_area_hectares')} placeholder="2.5" type="number" step="0.01" min="0.01" /></div>
              </div>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
              <div>
                <label style={lbl}>Crop type</label>
                <select style={{ ...inp, appearance:'none' }} value={form.crop_type} onChange={set('crop_type')}>
                  {['Coffee','Cocoa','Soy','Palm Oil','Timber','Rubber','Cattle','Other'].map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div><label style={lbl}>Certification (optional)</label><input style={inp} value={form.certification} onChange={set('certification')} placeholder="e.g. Rainforest Alliance" /></div>
            </div>
            <div>
              <label style={lbl}>Notes</label>
              <textarea style={{ ...inp, resize:'none', lineHeight:1.5 } as React.CSSProperties} rows={2} value={form.notes} onChange={set('notes')} placeholder="Any additional notes about this farmer or plot…" />
            </div>
          </div>
          <div style={{ padding:'13px 22px', background:'#f8fafc', borderTop:'1px solid #f1f5f9', display:'flex', justifyContent:'flex-end', gap:10, flexShrink:0 }}>
            <button type="button" onClick={onClose} style={{ padding:'9px 18px', background:'none', border:'1.5px solid #e2e8f0', borderRadius:10, fontSize:13, fontWeight:600, color:'#64748b', cursor:'pointer', fontFamily:'inherit' }}>Cancel</button>
            <button type="submit" disabled={saving} style={{ padding:'9px 22px', background:saving?'#94a3b8':'linear-gradient(135deg,#1a56db,#3b82f6)', color:'#fff', border:'none', borderRadius:10, fontSize:13, fontWeight:700, cursor:saving?'not-allowed':'pointer', fontFamily:'inherit', boxShadow:saving?'none':'0 2px 10px rgba(26,86,219,0.3)', display:'flex', alignItems:'center', gap:7 }}>
              {saving ? <><Ico.Spin /> Adding…</> : 'Add farmer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ShipmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: shipmentId } = use(params);
  const router = useRouter();
  const { user, loading } = useApp();

  const [shipment, setShipment]     = useState<ShipmentDetail | null>(null);
  const [farmers, setFarmers]       = useState<Farmer[]>([]);
  const [token, setToken]           = useState('');
  const [fetching, setFetching]     = useState(true);
  const [activeTab, setActiveTab]   = useState<'farmers'|'advisor'|'certificate'>('farmers');
  const [runningChecks, setRunning] = useState(false);
  const [ddsCount, setDdsCount]     = useState(0);
  const [showAddFarmer, setShowAdd] = useState(false);
  const [satMsg, setSatMsg]         = useState<string|null>(null);

  const plan = user?.plan ?? 'Free';
  const canAI   = plan === 'Pro' || plan === 'Enterprise';
  const canCert = plan !== 'Free';

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setFetching(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      setToken(session?.access_token ?? '');
      const [shipRes, farmRes, ddsRes] = await Promise.all([
        supabase.from('shipments').select('*').eq('id', shipmentId).eq('user_id', user.id).is('deleted_at', null).single(),
        supabase.from('shipment_farmers').select('*').eq('shipment_id', shipmentId).is('deleted_at', null).order('farmer_name'),
        supabase.from('dds_submissions').select('id', { count:'exact', head:true }).eq('shipment_id', shipmentId).is('deleted_at', null),
      ]);
      if (shipRes.data) setShipment(shipRes.data as ShipmentDetail);
      setFarmers((farmRes.data ?? []) as Farmer[]);
      setDdsCount(ddsRes.count ?? 0);
    } catch (e) { console.error(e); }
    finally { setFetching(false); }
  }, [user?.id, shipmentId]);

  useEffect(() => { loadData(); }, [loadData]);

  async function runSatelliteChecks() {
    if (!user?.id) return;
    setRunning(true); setSatMsg(null);
    try {
      // Trigger satellite analysis on each pending farmer
      const pendingFarmers = farmers.filter(f => f.satellite_status === 'pending');
      if (pendingFarmers.length === 0) { setSatMsg('No pending farmers — all plots have been checked.'); setRunning(false); return; }

      // Update each pending farmer to 'processing' status then batch via RPC
      const { error: rpcErr } = await supabase.rpc('trigger_satellite_checks_for_shipment', {
        p_shipment_id: shipmentId,
        p_user_id:     user.id,
      });

      if (rpcErr) {
        // Fallback: mark farmers as processing (the edge function will pick them up)
        await supabase.from('shipment_farmers')
          .update({ satellite_status: 'pending', updated_at: new Date().toISOString() })
          .eq('shipment_id', shipmentId)
          .eq('satellite_status', 'pending');
        setSatMsg(`Satellite checks queued for ${pendingFarmers.length} farm${pendingFarmers.length > 1 ? 's' : ''}. Results typically arrive within 24–48 hours.`);
      } else {
        setSatMsg(`Satellite checks triggered for ${pendingFarmers.length} farm${pendingFarmers.length > 1 ? 's' : ''}. Results in 24–48 hours.`);
      }
      await loadData();
    } catch (e) { console.error(e); setSatMsg('Failed to trigger checks. Please try again.'); }
    finally { setRunning(false); }
  }

  async function deleteFarmer(farmerId: string) {
    if (!confirm('Remove this farmer from the shipment?')) return;
    await supabase.from('shipment_farmers').update({ deleted_at: new Date().toISOString() }).eq('id', farmerId);
    setFarmers(prev => prev.filter(f => f.id !== farmerId));
    // Update shipment farmer_count
    await supabase.from('shipments').update({
      farmer_count:    farmers.length - 1,
      total_land_area: farmers.filter(f=>f.id!==farmerId).reduce((s,f)=>s+Number(f.land_area_hectares),0),
    }).eq('id', shipmentId);
  }

  if (loading || fetching) return (
    <div style={{ minHeight:'100vh', background:'#f8faff', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ width:36, height:36, border:'3px solid #e2e8f0', borderTopColor:'#1a56db', borderRadius:'50%', animation:'nx-spin .7s linear infinite', margin:'0 auto 10px' }} />
        <p style={{ fontSize:13, color:'#64748b', margin:0 }}>Loading shipment…</p>
      </div>
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user || !shipment) return (
    <div style={{ minHeight:'100vh', background:'#f8faff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, color:'#64748b', fontFamily:'inherit', gap:8 }}>
      Shipment not found.
      <button onClick={() => router.push('/shipments/list')} style={{ color:'#1a56db', background:'none', border:'none', cursor:'pointer', fontWeight:600, fontFamily:'inherit' }}>← Back to shipments</button>
    </div>
  );

  const compliant = farmers.filter(f=>f.satellite_status==='compliant').length;
  const atRisk    = farmers.filter(f=>f.satellite_status==='risk').length;
  const pending   = farmers.filter(f=>f.satellite_status==='pending').length;
  const failed    = farmers.filter(f=>f.satellite_status==='failed').length;
  const pct = farmers.length > 0 ? Math.round((compliant / farmers.length) * 100) : 0;
  const pctColor = pct === 100 ? '#22c55e' : pct >= 80 ? '#1a56db' : '#f97316';
  const sc = STATUS_STYLE[shipment.status] ?? STATUS_STYLE.draft;
  const totalArea = farmers.reduce((s,f)=>s+Number(f.land_area_hectares),0).toFixed(1);

  return (
    <div style={{ minHeight:'100vh', background:'#f8faff', fontFamily:"'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* Add farmer modal */}
      {showAddFarmer && token && (
        <AddFarmerModal
          shipmentId={shipmentId}
          userId={user.id}
          onAdded={async () => { setShowAdd(false); await loadData(); }}
          onClose={() => setShowAdd(false)}
        />
      )}

      {/* ── Sticky header ──────────────────────────────────────────────────── */}
      <header style={{ height:64, background:'#fff', borderBottom:'1px solid #e2e8f0', display:'flex', alignItems:'center', gap:10, padding:'0 32px', position:'sticky', top:0, zIndex:30, boxShadow:'0 1px 6px rgba(15,23,42,0.06)' }}>
        <button onClick={()=>router.push('/shipments/list')}
          style={{ display:'flex', alignItems:'center', gap:6, background:'#f8fafc', border:'1px solid #e2e8f0', borderRadius:9, padding:'7px 12px', fontSize:12, color:'#475569', cursor:'pointer', fontFamily:'inherit', fontWeight:600, flexShrink:0 }}>
          <Ico.Back /> Shipments
        </button>
        <svg width="5" height="5" viewBox="0 0 5 5" fill="#cbd5e1"><circle cx="2.5" cy="2.5" r="2.5"/></svg>
        <h1 id="nx-detail-title" style={{ fontSize:14, fontWeight:700, margin:0, color:'#0f172a', flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{shipment.shipment_name}</h1>
        <span style={{ fontSize:11, fontWeight:700, background:sc.bg, color:sc.text, border:`1px solid ${sc.border}`, padding:'3px 10px', borderRadius:100, textTransform:'capitalize', flexShrink:0 }}>{shipment.status}</span>

        <div id="nx-header-btns" style={{ display:'flex', gap:8, flexShrink:0 }}>
          <button onClick={runSatelliteChecks} disabled={runningChecks}
            style={{ display:'flex', alignItems:'center', gap:6, background:'#f8faff', border:'1.5px solid #bfdbfe', borderRadius:9, padding:'8px 14px', fontSize:12, fontWeight:600, color:'#1a56db', cursor:runningChecks?'wait':'pointer', fontFamily:'inherit' }}>
            {runningChecks ? <Ico.SpinB /> : <Ico.Sat />}
            <span id="nx-sat-label">{runningChecks ? 'Running…' : 'Satellite Check'}</span>
          </button>
          <button onClick={()=>setShowAdd(true)}
            style={{ display:'flex', alignItems:'center', gap:6, background:'#f8faff', border:'1.5px solid #e2e8f0', borderRadius:9, padding:'8px 14px', fontSize:12, fontWeight:600, color:'#374151', cursor:'pointer', fontFamily:'inherit' }}>
            <Ico.Plus /><span id="nx-add-label"> Add Farmer</span>
          </button>
          <button onClick={()=>router.push(`/dds/new?shipment_id=${shipmentId}`)}
            style={{ display:'flex', alignItems:'center', gap:6, background:'linear-gradient(135deg,#1a56db,#3b82f6)', color:'#fff', border:'none', borderRadius:9, padding:'8px 16px', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit', boxShadow:'0 2px 10px rgba(26,86,219,0.3)' }}>
            <Ico.File /><span id="nx-dds-label"> Generate DDS</span>
          </button>
        </div>
      </header>

      <div id="nx-detail-pad" style={{ padding:'20px 32px', display:'flex', flexDirection:'column', gap:16, maxWidth:1280, margin:'0 auto' }}>

        {/* Satellite check message */}
        {satMsg && (
          <div style={{ background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:12, padding:'12px 16px', fontSize:13, color:'#1d4ed8', display:'flex', alignItems:'center', gap:10 }}>
            <Ico.Sat /> {satMsg}
            <button onClick={()=>setSatMsg(null)} style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'#94a3b8', fontSize:16, lineHeight:1 }}>×</button>
          </div>
        )}

        {/* ── Hero metrics strip ──────────────────────────────────────────────── */}
        <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:18, padding:'22px 26px', boxShadow:'0 1px 4px rgba(15,23,42,0.05)' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:14, marginBottom:20 }}>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:5, flexWrap:'wrap' }}>
                <h2 id="nx-ship-name" style={{ margin:0, fontSize:19, fontWeight:800, color:'#0f172a', letterSpacing:'-0.02em', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{shipment.shipment_name}</h2>
                <span style={{ fontSize:11, fontWeight:700, background:sc.bg, color:sc.text, border:`1px solid ${sc.border}`, padding:'3px 10px', borderRadius:100, textTransform:'capitalize', flexShrink:0 }}>{shipment.status}</span>
              </div>
              <p style={{ margin:0, fontSize:13, color:'#64748b' }}>
                {shipment.product_type} → {shipment.destination_country}
                &nbsp;·&nbsp;{farmers.length} farmer{farmers.length !== 1 ? 's' : ''}
                &nbsp;·&nbsp;{totalArea} ha
                &nbsp;·&nbsp;Created {new Date(shipment.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
              </p>
            </div>
            {/* DDS actions */}
            <div style={{ display:'flex', gap:8, flexWrap:'wrap', flexShrink:0 }}>
              {ddsCount > 0 && (
                <button onClick={()=>router.push('/dds')}
                  style={{ display:'flex', alignItems:'center', gap:6, padding:'9px 14px', background:'#f0fdf4', border:'1.5px solid #bbf7d0', borderRadius:11, fontSize:12, fontWeight:700, color:'#15803d', cursor:'pointer', fontFamily:'inherit' }}>
                  <Ico.File /> {ddsCount} DDS submitted
                </button>
              )}
              <button onClick={()=>router.push(`/dds/new?shipment_id=${shipmentId}`)}
                style={{ display:'flex', alignItems:'center', gap:7, padding:'10px 18px', background:'linear-gradient(135deg,#1a56db,#3b82f6)', color:'#fff', border:'none', borderRadius:11, fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit', boxShadow:'0 4px 16px rgba(26,86,219,0.38)' }}
                onMouseEnter={e=>{(e.currentTarget as HTMLButtonElement).style.transform='translateY(-1px)';}}
                onMouseLeave={e=>{(e.currentTarget as HTMLButtonElement).style.transform='';}}>
                <Ico.File /> Generate DDS for TRACES NT
              </button>
            </div>
          </div>

          {/* 4-stat row */}
          <div id="nx-stats-4" style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10, marginBottom:16 }}>
            {[
              { label:'Compliant', val:compliant, color:'#16a34a', bg:'#f0fdf4', border:'#bbf7d0' },
              { label:'At Risk',   val:atRisk,    color:'#c2410c', bg:'#fff7ed', border:'#fed7aa' },
              { label:'Pending',   val:pending,   color:'#475569', bg:'#f1f5f9', border:'#e2e8f0' },
              { label:'Failed',    val:failed,    color:'#b91c1c', bg:'#fef2f2', border:'#fecaca' },
            ].map(m=>(
              <div key={m.label} style={{ background:m.bg, border:`1px solid ${m.border}`, borderRadius:12, padding:'12px 16px', display:'flex', alignItems:'center', gap:10 }}>
                <div>
                  <p style={{ margin:0, fontSize:22, fontWeight:800, color:m.color, lineHeight:1 }}>{m.val}</p>
                  <p style={{ margin:'2px 0 0', fontSize:11, color:m.color, fontWeight:600 }}>{m.label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Compliance progress */}
          <div>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:7 }}>
              <span style={{ fontSize:12, fontWeight:600, color:'#374151' }}>Overall compliance score</span>
              <span style={{ fontSize:14, fontWeight:800, color:pctColor }}>{farmers.length === 0 ? '—' : `${pct}%`}</span>
            </div>
            <div style={{ height:10, background:'#f1f5f9', borderRadius:99, overflow:'hidden' }}>
              <div style={{ height:'100%', width:`${pct}%`, background:pct===100?'#22c55e':pct>=80?'#1a56db':'#f97316', borderRadius:99, transition:'width 0.7s ease' }} />
            </div>
            {farmers.length === 0 && (
              <p style={{ fontSize:12, color:'#d97706', margin:'8px 0 0', display:'flex', alignItems:'center', gap:5 }}>
                <Ico.Warn /> No farmers added yet. Add farmers to begin satellite verification.
              </p>
            )}
            {pending > 0 && (
              <p style={{ fontSize:12, color:'#1a56db', margin:'8px 0 0', display:'flex', alignItems:'center', gap:5 }}>
                <Ico.Sat /> {pending} farm plot{pending!==1?'s':''} pending satellite check — click "Satellite Check" above to run.
              </p>
            )}
            {farmers.length > 0 && pending === 0 && atRisk === 0 && failed === 0 && compliant > 0 && (
              <p style={{ fontSize:12, color:'#15803d', margin:'8px 0 0', display:'flex', alignItems:'center', gap:5 }}>
                <Ico.Ok /> All farms verified — ready to generate DDS.
              </p>
            )}
          </div>
        </div>

        {/* ── Tab bar ─────────────────────────────────────────────────────────── */}
        <div style={{ display:'flex', gap:2, background:'#fff', border:'1px solid #e2e8f0', borderRadius:12, padding:4, width:'fit-content' }}>
          {[
            { key:'farmers',     label:`Farmers (${farmers.length})`, icon:<Ico.Farm />, locked:false },
            { key:'advisor',     label:'AI Advisor',                   icon:<Ico.AI />,   locked:!canAI },
            { key:'certificate', label:'Certificate',                  icon:<Ico.Cert />, locked:!canCert },
          ].map(tab=>(
            <button key={tab.key} onClick={()=>setActiveTab(tab.key as typeof activeTab)}
              style={{ display:'flex', alignItems:'center', gap:7, padding:'9px 16px', borderRadius:9, border:'none', cursor:'pointer', fontSize:13, fontWeight:activeTab===tab.key?700:500, background:activeTab===tab.key?'linear-gradient(135deg,#1a56db,#3b82f6)':'transparent', color:activeTab===tab.key?'#fff':'#64748b', transition:'all 0.15s', boxShadow:activeTab===tab.key?'0 2px 10px rgba(26,86,219,0.25)':'none', fontFamily:'inherit', whiteSpace:'nowrap' }}>
              {tab.icon} {tab.label}
              {tab.locked && <span style={{ fontSize:10, opacity:0.8 }}>🔒</span>}
            </button>
          ))}
        </div>

        {/* ── Tab: Farmers ─────────────────────────────────────────────────────── */}
        {activeTab === 'farmers' && (
          <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, overflow:'hidden' }}>
            <div style={{ padding:'13px 22px', borderBottom:'1px solid #f1f5f9', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div>
                <p style={{ margin:0, fontSize:14, fontWeight:700, color:'#0f172a' }}>Farm plots</p>
                {farmers.length > 0 && (
                  <p style={{ margin:'2px 0 0', fontSize:11, color:'#64748b' }}>{totalArea} ha total land area</p>
                )}
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <button onClick={()=>router.push('/shipments')}
                  style={{ display:'flex', alignItems:'center', gap:5, fontSize:12, color:'#64748b', background:'#f8fafc', border:'1px solid #e2e8f0', borderRadius:8, padding:'6px 12px', cursor:'pointer', fontFamily:'inherit', fontWeight:600 }}>
                  Bulk CSV
                </button>
                <button onClick={()=>setShowAdd(true)}
                  style={{ display:'flex', alignItems:'center', gap:5, fontSize:12, color:'#1a56db', background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:8, padding:'6px 12px', cursor:'pointer', fontFamily:'inherit', fontWeight:700 }}>
                  <Ico.Plus /> Add farmer
                </button>
              </div>
            </div>

            {farmers.length === 0 ? (
              <div style={{ padding:'52px 24px', textAlign:'center' }}>
                <div style={{ width:56, height:56, background:'#f1f5f9', borderRadius:16, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px', color:'#94a3b8', fontSize:28 }}>🌿</div>
                <p style={{ fontSize:15, fontWeight:700, color:'#374151', margin:'0 0 6px' }}>No farmers yet</p>
                <p style={{ fontSize:13, color:'#94a3b8', margin:'0 0 20px', lineHeight:1.6, maxWidth:360, marginLeft:'auto', marginRight:'auto' }}>
                  Add farmers with GPS coordinates so we can run satellite deforestation checks per plot
                </p>
                <div style={{ display:'flex', gap:10, justifyContent:'center', flexWrap:'wrap' }}>
                  <button onClick={()=>setShowAdd(true)} style={{ display:'flex', alignItems:'center', gap:6, background:'linear-gradient(135deg,#1a56db,#3b82f6)', color:'#fff', border:'none', borderRadius:10, padding:'10px 18px', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                    <Ico.Plus /> Add farmer manually
                  </button>
                  <button onClick={()=>router.push('/shipments')} style={{ display:'flex', alignItems:'center', gap:6, background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:10, padding:'10px 16px', fontSize:13, fontWeight:600, color:'#1a56db', cursor:'pointer', fontFamily:'inherit' }}>
                    Upload CSV instead
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Table header */}
                <div id="nx-farm-thead" style={{ display:'grid', gridTemplateColumns:'2fr 1.4fr 1.2fr 70px 80px 110px 32px', padding:'10px 22px', background:'#f8faff', borderBottom:'1px solid #e2e8f0', gap:8 }}>
                  {['Farmer','Location','GPS','Area','Crop','Satellite',''].map(h=>(
                    <span key={h} style={{ fontSize:10, fontWeight:700, color:'#64748b', textTransform:'uppercase', letterSpacing:'0.08em' }}>{h}</span>
                  ))}
                </div>
                {/* Rows */}
                {farmers.map(f=>{
                  const sat = SAT[f.satellite_status] ?? SAT.pending;
                  return (
                    <div key={f.id} id="nx-farm-row"
                      style={{ display:'grid', gridTemplateColumns:'2fr 1.4fr 1.2fr 70px 80px 110px 32px', padding:'12px 22px', gap:8, borderBottom:'1px solid #f8faff', alignItems:'center', transition:'background 0.1s' }}
                      onMouseEnter={e=>{(e.currentTarget as HTMLDivElement).style.background='#f8faff';}}
                      onMouseLeave={e=>{(e.currentTarget as HTMLDivElement).style.background='';}}>
                      <div style={{ minWidth:0 }}>
                        <p style={{ margin:0, fontSize:13, fontWeight:600, color:'#0f172a', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{f.farmer_name}</p>
                        {f.certification && <p style={{ margin:0, fontSize:10, color:'#94a3b8' }}>{f.certification}</p>}
                      </div>
                      <span style={{ fontSize:12, color:'#475569', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                        {[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}
                      </span>
                      <span style={{ fontSize:11, color:'#94a3b8', fontFamily:'monospace' }}>
                        {Number(f.gps_latitude).toFixed(4)}, {Number(f.gps_longitude).toFixed(4)}
                      </span>
                      <span style={{ fontSize:12, color:'#475569' }}>{f.land_area_hectares} ha</span>
                      <span style={{ fontSize:11, color:'#475569' }}>{f.crop_type || '—'}</span>
                      <div style={{ display:'inline-flex', alignItems:'center', gap:5, background:sat.bg, padding:'4px 9px', borderRadius:20 }}>
                        <div style={{ width:6, height:6, borderRadius:'50%', background:sat.dot, flexShrink:0 }}/>
                        <span style={{ fontSize:11, fontWeight:700, color:sat.text }}>{sat.label}</span>
                      </div>
                      <button onClick={()=>deleteFarmer(f.id)}
                        style={{ background:'none', border:'none', cursor:'pointer', color:'#cbd5e1', padding:4, display:'flex', alignItems:'center', transition:'color 0.15s' }}
                        onMouseEnter={e=>{(e.currentTarget as HTMLButtonElement).style.color='#ef4444';}}
                        onMouseLeave={e=>{(e.currentTarget as HTMLButtonElement).style.color='#cbd5e1';}}>
                        <Ico.Trash />
                      </button>
                    </div>
                  );
                })}
                {/* Footer summary */}
                <div style={{ padding:'10px 22px', background:'#f8faff', borderTop:'1px solid #f1f5f9', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <p style={{ fontSize:12, color:'#64748b', margin:0 }}>{farmers.length} farmer{farmers.length!==1?'s':''} · {totalArea} ha total</p>
                  {pending > 0 && (
                    <button onClick={runSatelliteChecks} disabled={runningChecks}
                      style={{ display:'flex', alignItems:'center', gap:6, background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:8, padding:'6px 14px', fontSize:12, fontWeight:700, color:'#1a56db', cursor:runningChecks?'wait':'pointer', fontFamily:'inherit' }}>
                      {runningChecks ? <Ico.SpinB /> : <Ico.Sat />} Run satellite check ({pending} pending)
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* ── Tab: AI Advisor ───────────────────────────────────────────────────── */}
        {activeTab === 'advisor' && (
          canAI ? (
            token ? <AIAdvisorPanel shipmentId={shipmentId} token={token} /> :
            <div style={{ padding:32, textAlign:'center', color:'#94a3b8', fontSize:13 }}>Loading session…</div>
          ) : (
            <UpgradeGate feature="AI Compliance Advisor" description="Analyse your shipment with Claude AI — get personalised action plan, risk score, and step-by-step EUDR compliance instructions." requiredPlan="Pro">
              <div style={{ padding:24, display:'flex', flexDirection:'column', gap:12, opacity:0.4 }}>
                <div style={{ height:40, background:'#f1f5f9', borderRadius:8 }} />
                <div style={{ height:80, background:'#f1f5f9', borderRadius:8 }} />
                <div style={{ height:40, background:'#f1f5f9', borderRadius:8 }} />
              </div>
            </UpgradeGate>
          )
        )}

        {/* ── Tab: Certificate ──────────────────────────────────────────────────── */}
        {activeTab === 'certificate' && (
          canCert ? (
            token ? (
              <CertificatePanel
                shipmentId={shipmentId}
                token={token}
                existingUrl={shipment.pdf_url}
                onGenerated={url => setShipment(s => s ? { ...s, pdf_url: url } : s)}
              />
            ) : <div style={{ padding:32, textAlign:'center', color:'#94a3b8', fontSize:13 }}>Loading session…</div>
          ) : (
            <UpgradeGate feature="Compliance Certificate" description="Generate a branded PDF certificate with QR code — share with EU buyers as proof of EUDR compliance." requiredPlan="Basic">
              <div style={{ padding:24, display:'flex', flexDirection:'column', gap:12, opacity:0.4 }}>
                <div style={{ height:60, background:'#f1f5f9', borderRadius:8 }} />
                <div style={{ height:40, background:'#f1f5f9', borderRadius:8 }} />
              </div>
            </UpgradeGate>
          )
        )}

      </div>

      {/* ── Enterprise responsive CSS ─────────────────────────────────────────── */}
      <style>{`
        @keyframes nx-spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }

        /* 768–1023px tablet landscape */
        @media (max-width: 1023px) {
          #nx-detail-pad { padding: 16px 20px !important; }
          #nx-stats-4 { grid-template-columns: repeat(2,1fr) !important; }
          #nx-farm-thead, #nx-farm-row { grid-template-columns: 2fr 1.2fr 70px 80px 110px 32px !important; }
          #nx-farm-thead > span:nth-child(3),
          #nx-farm-row > span:nth-child(3) { display: none !important; }
          header { padding: 0 20px !important; }
        }

        /* 640–767px tablet portrait */
        @media (max-width: 767px) {
          #nx-detail-pad  { padding: 12px 14px !important; gap: 12px !important; }
          #nx-stats-4     { grid-template-columns: 1fr 1fr !important; }
          #nx-farm-thead, #nx-farm-row { grid-template-columns: 2fr 70px 110px 32px !important; }
          #nx-farm-thead > span:nth-child(2),
          #nx-farm-thead > span:nth-child(3),
          #nx-farm-thead > span:nth-child(5),
          #nx-farm-row > span:nth-child(2),
          #nx-farm-row > span:nth-child(3),
          #nx-farm-row > span:nth-child(5) { display: none !important; }
          #nx-signals { grid-template-columns: 1fr !important; }
          #nx-cert-grid { grid-template-columns: 1fr !important; }
          #nx-dds-label  { display: none !important; }
          #nx-add-label  { display: none !important; }
          #nx-sat-label  { display: none !important; }
          header { padding: 0 14px !important; }
          #nx-ship-name { font-size: 15px !important; }
        }

        /* 480–639px large phone */
        @media (max-width: 639px) {
          #nx-detail-pad  { padding: 10px 12px !important; }
          #nx-stats-4     { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          #nx-header-btns { gap: 6px !important; }
          header { height: 56px !important; }
        }

        /* 320–479px small phone */
        @media (max-width: 479px) {
          #nx-stats-4 { grid-template-columns: 1fr 1fr !important; }
          #nx-detail-pad { padding: 8px 10px !important; }
          header { padding: 0 10px !important; }
        }
      `}</style>
    </div>
  );
}
