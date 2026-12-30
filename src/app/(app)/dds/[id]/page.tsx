'use client';

import { use, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { generateTracesXML, generateTracesGeoJSON, generateTracesFilename } from '@/lib/tracesXMLGenerator';
import type { EUDRGeometry } from '@/lib/geojsonUtils';
import KisanMilestoneCard from '@/components/KisanMilestoneCard';
import {
  DownloadSimple,
  Check,
  CaretLeft,
  ArrowSquareOut,
  ArrowsClockwise,
  Package,
  MapTrifold,
  GlobeHemisphereEast,
  Warning,
} from '@phosphor-icons/react';

interface DDSRecord {
  id: string;
  reference_number: string;
  hs_code: string;
  net_mass_kg: number;
  invoice_number: string;
  buyer_name: string;
  buyer_address: string;
  buyer_country: string;
  xml_content: string | null;
  geojson_payload?: unknown;
  passport_token?: string | null;
  status: string;
  shipment_id: string | null;
  created_at: string;
  updated_at: string;
}

interface ShipmentFarmer {
  id: string;
  farmer_name: string;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  village: string | null;
  district: string | null;
  state: string | null;
  satellite_status: string;
  deforestation_detected: boolean;
  geometry_geojson?: EUDRGeometry | null;
}

const IcoDown     = () => <DownloadSimple size={15} weight="duotone" />;
const IcoCheck    = () => <Check size={14} weight="bold" />;
const IcoBack     = () => <CaretLeft size={16} weight="bold" />;
const IcoExtLink  = () => <ArrowSquareOut size={13} weight="duotone" />;
const IcoRefresh  = () => <ArrowsClockwise size={14} weight="bold" />;
const IcoShip     = () => <Package size={15} weight="duotone" />;
const IcoFarm     = () => <MapTrifold size={14} weight="duotone" />;
const IcoTraces   = () => <GlobeHemisphereEast size={14} weight="duotone" />;

// ─── Status config ─────────────────────────────────────────────────────────
const STATUS: Record<string, { bg: string; text: string; dot: string; border: string; label: string }> = {
  Draft:     { bg: '#f1f5f9', text: '#475569', dot: '#94a3b8', border: '#e2e8f0', label: 'Draft' },
  Pending:   { bg: '#fff7ed', text: '#c2410c', dot: '#f97316', border: '#fde68a', label: 'Pending' },
  Submitted: { bg: '#f0fdf4', text: '#15803d', dot: '#22c55e', border: '#bbf7d0', label: 'Submitted' },
  Approved:  { bg: '#eaf2ee', text: '#1d4ed8', dot: '#166534', border: '#cce0d6', label: 'Approved' },
  Rejected:  { bg: '#fef2f2', text: '#b91c1c', dot: '#ef4444', border: '#fecaca', label: 'Rejected' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS[status] ?? STATUS.Draft;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 13px', borderRadius: 100, background: cfg.bg, border: `1px solid ${cfg.border}`, fontSize: 12, fontWeight: 700, color: cfg.text }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
      {cfg.label}
    </span>
  );
}

// ─── HS code descriptions ─────────────────────────────────────────────────
const HS_LABELS: Record<string, string> = {
  '0901.11': 'Coffee, not roasted, not decaffeinated',
  '0901.12': 'Coffee, not roasted, decaffeinated',
  '0901.21': 'Coffee, roasted, not decaffeinated',
  '1801.00': 'Cocoa beans',
  '1511.10': 'Palm oil (crude)',
  '4001.10': 'Natural rubber latex',
  '1201.90': 'Soya beans',
};

export default function DDSDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user, loading } = useApp();

  const [record, setRecord]       = useState<DDSRecord | null>(null);
  const [farmers, setFarmers]     = useState<ShipmentFarmer[]>([]);
  const [userProfile, setUserProfile] = useState<{ company_name: string | null; company_gstin: string | null; company_eori: string | null; company_city: string | null; company_state: string | null } | null>(null);
  const [fetching, setFetching]   = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [updating, setUpdating]   = useState(false);
  const [regenerating, setRegen]  = useState(false);
  const [showXml, setShowXml]     = useState(false);
  const [copied, setCopied]       = useState(false);
  const [tracesRef, setTracesRef] = useState('');

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  const userId = user?.id;

  const load = useCallback(async () => {
    if (!userId) return;
    setFetching(true); setError(null);
    const { data, error: e } = await supabase
      .from('dds_submissions')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .is('deleted_at', null)
      .single();
    if (e || !data) { setError('DDS not found or access denied'); setFetching(false); return; }
    setRecord(data);

    const { data: profile } = await supabase.from('users').select('company_name,company_gstin,company_eori,company_city,company_state').eq('id', userId).single();
    setUserProfile(profile);

    // Load linked farmers if shipment_id exists
    if (data.shipment_id) {
      const { data: rawFarmerData, error: fErr } = await supabase
        .from('shipment_farmers')
        .select('id,farmer_name,gps_latitude,gps_longitude,land_area_hectares,village,district,state,satellite_status,deforestation_detected,geometry_geojson')
        .eq('shipment_id', data.shipment_id)
        .is('deleted_at', null);
      let farmerData = rawFarmerData;
      if (fErr && fErr.message?.includes('geometry_geojson')) {
        const fb = await supabase
          .from('shipment_farmers')
          .select('id,farmer_name,gps_latitude,gps_longitude,land_area_hectares,village,district,state,satellite_status,deforestation_detected')
          .eq('shipment_id', data.shipment_id)
          .is('deleted_at', null);
        farmerData = (fb.data ?? []).map(f => ({ ...f, geometry_geojson: null }));
      }
      setFarmers(farmerData ?? []);
    }
    setFetching(false);
  }, [userId, id]);

  useEffect(() => {
    const t = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(t);
  }, [load]);

  function downloadGeoJSON() {
    if (!record) return;
    const companyAddr = [userProfile?.company_city, userProfile?.company_state, 'India'].filter(Boolean).join(', ');
    const geojson = record.geojson_payload || generateTracesGeoJSON({
      companyName: userProfile?.company_name ?? '',
      companyAddress: companyAddr,
      operatorEORI: userProfile?.company_eori ?? undefined,
      productType: HS_LABELS[record.hs_code] ?? record.hs_code,
      hsCode: record.hs_code,
      netMass: record.net_mass_kg,
      originCountry: 'IN',
      dateOfProduction: record.created_at.split('T')[0],
      referenceNumber: record.reference_number,
      farmers: farmers.filter(f => f.satellite_status === 'compliant' && !f.deforestation_detected),
    });
    const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/geo+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = generateTracesFilename(record.reference_number, 'geojson'); a.click();
    URL.revokeObjectURL(url);
  }

  async function copyPassportLink() {
    if (!record) return;
    const token = record.passport_token || record.reference_number;
    const url = `${window.location.origin}/passport/${encodeURIComponent(token)}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  function downloadXML(xml: string, refNum: string) {
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = generateTracesFilename(refNum); a.click();
    URL.revokeObjectURL(url);
  }

  async function copyXML() {
    if (!record?.xml_content) return;
    await navigator.clipboard.writeText(record.xml_content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function buildXML(r: DDSRecord, farmerList: ShipmentFarmer[]): string {
    const companyAddr = [userProfile?.company_city, userProfile?.company_state, 'India'].filter(Boolean).join(', ');
    return generateTracesXML({
      companyName: userProfile?.company_name ?? '',
      companyAddress: companyAddr,
      operatorEORI: userProfile?.company_eori ?? undefined,
      productType: HS_LABELS[r.hs_code] ?? r.hs_code,
      hsCode: r.hs_code,
      netMass: r.net_mass_kg,
      originCountry: 'IN',
      dateOfProduction: new Date(r.created_at).toISOString().split('T')[0],
      referenceNumber: r.reference_number,
      invoiceNumber: r.invoice_number || undefined,
      buyerName: r.buyer_name,
      buyerAddress: r.buyer_address || undefined,
      buyerCountry: r.buyer_country || undefined,
      farmers: farmerList.filter(f => f.satellite_status === 'compliant' && !f.deforestation_detected),
    });
  }

  async function regenerateXML() {
    if (!record) return;
    setRegen(true);
    const xml = buildXML(record, farmers);
    await supabase.from('dds_submissions')
      .update({ xml_content: xml, updated_at: new Date().toISOString() })
      .eq('id', id);
    setRecord(r => r ? { ...r, xml_content: xml } : r);
    setRegen(false);
    downloadXML(xml, record.reference_number);
  }

  async function markSubmitted() {
    if (!record) return;
    setUpdating(true);
    await supabase.from('dds_submissions')
      .update({ status: 'Submitted', updated_at: new Date().toISOString() })
      .eq('id', id);
    await supabase.from('audit_log').insert({
      user_id:    user!.id,
      action:     'DDS_SUBMITTED',
      table_name: 'dds_submissions',
      record_id:  id,
      new_values: { status: 'Submitted' },
    });
    setRecord(r => r ? { ...r, status: 'Submitted' } : r);
    setUpdating(false);
  }

  async function markApproved() {
    if (!record || !tracesRef.trim()) return;
    setUpdating(true);
    await supabase.from('dds_submissions')
      .update({ status: 'Approved', updated_at: new Date().toISOString() })
      .eq('id', id);
    await supabase.from('audit_log').insert({
      user_id:    user!.id,
      action:     'DDS_APPROVED',
      table_name: 'dds_submissions',
      record_id:  id,
      new_values: { status: 'Approved', traces_reference: tracesRef.trim() },
    });
    setRecord(r => r ? { ...r, status: 'Approved' } : r);
    setUpdating(false);
  }

  const canSubmit = record && record.status !== 'Submitted' && record.status !== 'Approved';
  const compliantCount = farmers.filter(f => f.satellite_status === 'compliant').length;

  if (loading || fetching) return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f7f7f4' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#0f4c3a', borderRadius: '50%', animation: 'spin .7s linear infinite' }} />
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        @media (max-width: 767px) {
          #nx-dds-detail-hdr { position: static !important; padding: 0 14px !important; }
          #nx-dds-detail-info { grid-template-columns: 1fr !important; gap: 12px !important; }
        }
      `}</style>
    </div>
  );

  if (error || !record) return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', padding: 32, fontFamily: 'inherit' }}>
      <div style={{ maxWidth: 640, margin: '0 auto', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 14, padding: '16px 20px', fontSize: 14, color: '#b91c1c', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{error ?? 'DDS not found'}</span>
        <button onClick={() => router.push('/dds')} style={{ fontSize: 13, color: '#0f4c3a', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>← Back to DDS list</button>
      </div>
    </div>
  );

  const cfg = STATUS[record.status] ?? STATUS.Draft;

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <div id="nx-dds-detail-hdr" style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 24px', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', minHeight: 64, padding: '10px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button onClick={() => router.push('/dds')}
              style={{ color: '#64748b', background: 'none', border: 'none', cursor: 'pointer', padding: 8, borderRadius: 8, display: 'flex', alignItems: 'center' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}>
              <IcoBack />
            </button>
            <div style={{ height: 20, width: 1, background: '#e2e8f0' }} />
            <span style={{ fontFamily: 'monospace', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>{record.reference_number}</span>
            <StatusBadge status={record.status} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {record.xml_content ? (
              <>
                <button onClick={regenerateXML} disabled={regenerating}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', background: '#fff', cursor: regenerating ? 'wait' : 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#cce0d6'; (e.currentTarget as HTMLButtonElement).style.background = '#f7f7f4'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#e2e8f0'; (e.currentTarget as HTMLButtonElement).style.background = '#fff'; }}>
                  <IcoRefresh /> {regenerating ? 'Generating…' : 'Re-generate XML'}
                </button>
                <button onClick={() => downloadXML(record.xml_content!, record.reference_number)}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: 10, fontSize: 13, fontWeight: 700, color: '#15803d', cursor: 'pointer', fontFamily: 'inherit' }}>
                  <IcoDown /> Download XML
                </button>
                <button onClick={downloadGeoJSON}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: '#eaf2ee', border: '1.5px solid #cce0d6', borderRadius: 10, fontSize: 13, fontWeight: 700, color: '#1d4ed8', cursor: 'pointer', fontFamily: 'inherit' }}>
                  <IcoDown /> GeoJSON
                </button>
                <a
                  href={`/passport/${encodeURIComponent(record.passport_token || record.reference_number)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: '#faf5ff', border: '1.5px solid #ddd6fe', borderRadius: 10, fontSize: 13, fontWeight: 700, color: '#7c3aed', textDecoration: 'none' }}>
                  <IcoExtLink /> Open Passport
                </a>
                <button onClick={copyPassportLink}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', background: '#fff', border: '1.5px solid #ddd6fe', borderRadius: 10, fontSize: 12, fontWeight: 600, color: '#7c3aed', cursor: 'pointer', fontFamily: 'inherit' }}>
                  {copied ? '✓ Copied' : 'Copy Link'}
                </button>
              </>
            ) : (
              <button onClick={regenerateXML} disabled={regenerating}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: regenerating ? 'wait' : 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(26,86,219,0.35)' }}>
                <IcoDown /> {regenerating ? 'Generating…' : 'Generate XML'}
              </button>
            )}
            {canSubmit && (
              <button onClick={markSubmitted} disabled={updating}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: 'linear-gradient(135deg,#16a34a,#22c55e)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: updating ? 'wait' : 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(22,163,74,0.35)' }}>
                <IcoCheck /> {updating ? 'Updating…' : 'Mark Submitted'}
              </button>
            )}
            {record.status === 'Submitted' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="EU TRACES Ref #"
                  value={tracesRef}
                  onChange={e => setTracesRef(e.target.value)}
                  style={{ padding: '7px 10px', border: '1.5px solid #cce0d6', borderRadius: 8, fontSize: 12, width: 150, outline: 'none' }}
                />
                <button
                  onClick={markApproved}
                  disabled={updating || !tracesRef.trim()}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: tracesRef.trim() ? '#1d4ed8' : '#94a3b8', color: '#fff', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: tracesRef.trim() ? 'pointer' : 'not-allowed', fontFamily: 'inherit' }}>
                  <IcoCheck /> {updating ? 'Saving…' : 'Mark Approved'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* ── Status timeline ──────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '18px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
            {(['Draft','Pending','Submitted','Approved'] as const).map((step, i) => {
              const isActive = record.status === step;
              const isPast = ['Draft','Pending','Submitted','Approved'].indexOf(record.status) > i;
              const scfg = STATUS[step];
              return (
                <div key={step} style={{ display: 'flex', alignItems: 'center', flex: i < 3 ? 1 : 0 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 28, height: 28, borderRadius: '50%', border: `2px solid ${isActive ? scfg.dot : isPast ? '#22c55e' : '#e2e8f0'}`, background: isActive ? scfg.dot : isPast ? '#22c55e' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isActive || isPast ? '#fff' : '#cbd5e1', transition: 'all 0.2s' }}>
                      {isPast ? <IcoCheck /> : <span style={{ fontSize: 11, fontWeight: 700 }}>{i + 1}</span>}
                    </div>
                    <span style={{ fontSize: 10, fontWeight: isActive ? 700 : 500, color: isActive ? scfg.text : isPast ? '#64748b' : '#94a3b8', whiteSpace: 'nowrap' }}>{step}</span>
                  </div>
                  {i < 3 && <div style={{ flex: 1, height: 2, background: isPast ? '#22c55e' : '#e2e8f0', margin: '0 4px', marginBottom: 22, transition: 'background 0.2s' }} />}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Info grid ───────────────────────────────────────────────────── */}
        <div id="nx-dds-detail-info" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {/* Commodity card */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '20px 24px' }}>
            <h3 style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 16px' }}>Commodity</h3>
            <dl style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { k: 'HS Code',      v: record.hs_code, mono: true },
                { k: 'Description',  v: HS_LABELS[record.hs_code] ?? '—' },
                { k: 'Net Mass',     v: record.net_mass_kg > 0 ? `${Number(record.net_mass_kg).toLocaleString('en-IN')} kg` : '—' },
                { k: 'Invoice No.',  v: record.invoice_number || '—' },
              ].map(row => (
                <div key={row.k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingBottom: 10, borderBottom: '1px solid #f7f7f4', fontSize: 13 }}>
                  <dt style={{ color: '#64748b', flexShrink: 0 }}>{row.k}</dt>
                  <dd style={{ fontWeight: 600, color: '#0f172a', margin: 0, textAlign: 'right', fontFamily: row.mono ? 'monospace' : 'inherit' }}>{row.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Buyer card */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '20px 24px' }}>
            <h3 style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 16px' }}>Buyer (EU)</h3>
            <dl style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { k: 'Name',    v: record.buyer_name },
                { k: 'Country', v: record.buyer_country || '—' },
                { k: 'Address', v: record.buyer_address || '—' },
                { k: 'Created', v: new Date(record.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) },
              ].map(row => (
                <div key={row.k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingBottom: 10, borderBottom: '1px solid #f7f7f4', fontSize: 13 }}>
                  <dt style={{ color: '#64748b', flexShrink: 0 }}>{row.k}</dt>
                  <dd style={{ fontWeight: 600, color: '#0f172a', margin: 0, textAlign: 'right' }}>{row.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* ── Linked farmers ──────────────────────────────────────────────── */}
        {farmers.length > 0 && (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ color: '#64748b' }}><IcoFarm /></div>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>Linked Farm Data</h3>
                <span style={{ fontSize: 11, fontWeight: 600, color: '#15803d', background: '#f0fdf4', padding: '3px 8px', borderRadius: 20, border: '1px solid #bbf7d0' }}>{compliantCount} compliant</span>
              </div>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>{farmers.length} total farmers</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f7f7f4' }}>
                    {['Farmer', 'Location', 'GPS Coordinates', 'Area (ha)', 'Satellite Status'].map(h => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '1px solid #e2e8f0' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {farmers.map((f, i) => (
                    <tr key={f.id} style={{ borderBottom: i < farmers.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                      <td style={{ padding: '11px 16px', fontWeight: 600, color: '#0f172a' }}>{f.farmer_name}</td>
                      <td style={{ padding: '11px 16px', color: '#64748b' }}>{[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}</td>
                      <td style={{ padding: '11px 16px', fontFamily: 'monospace', fontSize: 12, color: '#475569' }}>{f.gps_latitude}, {f.gps_longitude}</td>
                      <td style={{ padding: '11px 16px', color: '#474569' }}>{f.land_area_hectares}</td>
                      <td style={{ padding: '11px 16px' }}>
                        {f.deforestation_detected ? (
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#b91c1c', background: '#fef2f2', padding: '3px 9px', borderRadius: 20, border: '1px solid #fecaca' }}>⚠ Deforestation</span>
                        ) : f.satellite_status === 'compliant' ? (
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#15803d', background: '#f0fdf4', padding: '3px 9px', borderRadius: 20, border: '1px solid #bbf7d0' }}>✓ Compliant</span>
                        ) : (
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '3px 9px', borderRadius: 20 }}>{f.satellite_status}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── XML content ─────────────────────────────────────────────────── */}
        {record.xml_content ? (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ padding: '14px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>Generated XML (TRACES NT format)</h3>
                <span style={{ fontSize: 11, fontWeight: 600, color: '#7c3aed', background: '#f5f3ff', padding: '3px 9px', borderRadius: 20, border: '1px solid #e9d5ff' }}>EUDR compliant</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={copyXML} style={{ fontSize: 12, color: '#0f4c3a', background: 'none', border: '1px solid #cce0d6', borderRadius: 7, padding: '5px 12px', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>
                  {copied ? '✓ Copied' : 'Copy XML'}
                </button>
                <button onClick={() => setShowXml(s => !s)} style={{ fontSize: 12, color: '#64748b', background: 'none', border: '1px solid #e2e8f0', borderRadius: 7, padding: '5px 12px', cursor: 'pointer', fontFamily: 'inherit' }}>
                  {showXml ? 'Hide' : 'View XML'}
                </button>
              </div>
            </div>
            {showXml && (
              <pre style={{ padding: '16px 24px', fontSize: 11, fontFamily: 'monospace', color: '#374151', background: '#f7f7f4', overflowX: 'auto', lineHeight: 1.65, maxHeight: 360, margin: 0 }}>
                {record.xml_content}
              </pre>
            )}
            {!showXml && (
              <div style={{ padding: '12px 24px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: '#64748b' }}>
                <span>XML file ready · {(record.xml_content.length / 1024).toFixed(1)} KB</span>
                <span>·</span>
                <span>{(record.xml_content.match(/(<Geolocation>|<farmer>)/gi) || []).length} farm GPS locations included</span>
                <button onClick={() => downloadXML(record.xml_content!, record.reference_number)}
                  style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#16a34a', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>
                  <IcoDown /> Download
                </button>
              </div>
            )}
          </div>
        ) : (
          <div style={{ background: '#fff7ed', border: '1px solid #fde68a', borderRadius: 16, padding: '20px 24px', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <Warning size={20} weight="duotone" color="#d97706" style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <p style={{ fontSize: 13, fontWeight: 700, color: '#92400e', margin: '0 0 4px' }}>XML not generated yet</p>
              <p style={{ fontSize: 13, color: '#78350f', margin: 0 }}>Click <strong>Generate XML</strong> above to create the EUDR-compliant XML file for TRACES NT submission.</p>
            </div>
          </div>
        )}

        {record.shipment_id && (
          <KisanMilestoneCard
            shipmentId={record.shipment_id}
            referenceNumber={record.reference_number}
            buyerCountry={record.buyer_country}
          />
        )}

        {/* ── TRACES NT submission guide ───────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ padding: '16px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ color: '#0f4c3a' }}><IcoTraces /></div>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>How to submit to EU TRACES NT</h3>
          </div>
          <div style={{ padding: '20px 24px' }}>
            <ol style={{ display: 'flex', flexDirection: 'column', gap: 14, margin: 0, padding: 0, listStyle: 'none' }}>
              {[
                { step: 1, done: !!record.xml_content, text: 'Generate the XML file', sub: 'Click the "Generate XML" or "Download XML" button above.' },
                { step: 2, done: false, text: 'Log in to EU TRACES NT', sub: 'Go to eudr.webcloud.ec.europa.eu/tracesnt and sign in with your EU Login account.' },
                { step: 3, done: false, text: 'Navigate to EUDR → DDS → Import XML', sub: 'Find the "Due Diligence Statements" module and click "Import".' },
                { step: 4, done: false, text: 'Upload the XML file and submit', sub: 'Select the downloaded XML file and submit the DDS filing.' },
                { step: 5, done: record.status === 'Submitted' || record.status === 'Approved', text: 'Return here and click "Mark Submitted"', sub: 'This updates your compliance record and notifies your team.' },
              ].map(item => (
                <li key={item.step} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: item.done ? '#16a34a' : '#f1f5f9', border: `2px solid ${item.done ? '#16a34a' : '#e2e8f0'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: item.done ? '#fff' : '#94a3b8', fontSize: 12, fontWeight: 700 }}>
                    {item.done ? <IcoCheck /> : item.step}
                  </div>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', margin: '0 0 3px', lineHeight: 1.3 }}>{item.text}</p>
                    <p style={{ fontSize: 12, color: '#64748b', margin: 0, lineHeight: 1.5 }}>{item.sub}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>EU TRACES NT portal for EUDR submissions</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a href="https://acceptance.eudr.webcloud.ec.europa.eu/tracesnt/" target="_blank" rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', background: '#eaf2ee', color: '#0f4c3a', border: '1px solid #cce0d6', borderRadius: 10, fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                  Acceptance Portal <IcoExtLink />
                </a>
                <a href="https://eudr.webcloud.ec.europa.eu/tracesnt/" target="_blank" rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: '#0f4c3a', color: '#fff', borderRadius: 10, fontSize: 13, fontWeight: 700, textDecoration: 'none', boxShadow: '0 2px 12px rgba(15,76,58,0.28)' }}>
                  Open EU TRACES NT (EU Login required) <IcoExtLink />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        @media (max-width: 767px) {
          #nx-dds-detail-hdr { position: static !important; padding: 0 14px !important; }
          #nx-dds-detail-info { grid-template-columns: 1fr !important; gap: 12px !important; }
        }
      `}</style>
    </div>
  );
}
