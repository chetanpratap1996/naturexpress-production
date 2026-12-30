'use client';

import { use, useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useApp } from '@/lib/AppContext';
import SatelliteTimelineCard from '@/components/SatelliteTimelineCard';
import LegalityQuestionnaireCard from '@/components/LegalityQuestionnaireCard';
import PlotCaseTrackerCard from '@/components/PlotCaseTrackerCard';
import { supabase } from '@/lib/supabase';
import { parseGeoJSONText, parseKMLText } from '@/lib/geojsonUtils';
import KisanLedgerPanel from '@/components/KisanLedgerPanel';
import WhispRiskDecisionPanel from '@/components/WhispRiskDecisionPanel';
import type { ShadeCoffeeOverride } from '@/lib/riskDecisionTree';
import {
  CaretLeft,
  CaretRight,
  Check,
  X,
  Broadcast,
  MapPin,
  ArrowsClockwise,
  Package,
} from '@phosphor-icons/react';

interface FarmerDetail {
  id: string;
  shipment_id: string;
  user_id: string;
  farmer_name: string;
  farmer_id: string | null;
  phone: string | null;
  village: string | null;
  district: string | null;
  state: string | null;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  plot_number: string | null;
  survey_number: string | null;
  gps_verified: boolean;
  satellite_status: 'pending' | 'compliant' | 'risk' | 'failed';
  satellite_checked_at: string | null;
  deforestation_detected: boolean;
  crop_type: string | null;
  certification: string | null;
  notes: string | null;
  geometry_geojson?: { type: string; coordinates: unknown } | null;
  geometry_type?: string | null;
  ndvi_2020?: number | null;
  ndvi_current?: number | null;
  created_at: string;
  updated_at: string;
}

const PolygonDrawer = dynamic(() => import('@/components/PolygonDrawer'), { ssr: false });

interface LinkedShipment {
  id: string;
  shipment_name: string;
  product_type: string;
  destination_country: string;
  status: string;
  compliance_score: number | null;
}

// ─── Dynamic import: FarmerMap ssr:false ─────────────────────────────────────
const FarmerMap = dynamic(
  () => import('@/components/FarmerMap').catch(() => {
    const Fallback = ({ height }: { height: number }) => (
      <div style={{ height, background: '#f7f7f4', borderRadius: 12, border: '1px solid #e5e4de', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Map component loading…</p>
      </div>
    );
    return { default: Fallback } as never;
  }),
  {
    ssr: false,
    loading: () => (
      <div style={{ height: 320, background: '#f7f7f4', borderRadius: 12, border: '1px solid #e5e4de', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 32, height: 32, border: '3px solid #cce0d6', borderTopColor: '#0f4c3a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', margin: '0 auto 10px' }} />
          <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Loading map…</p>
        </div>
      </div>
    ),
  }
);

const IcoBack    = () => <CaretLeft size={16} weight="bold" />;
const IcoCheck   = () => <Check size={13} weight="bold" />;
const IcoX       = () => <X size={13} weight="bold" />;
const IcoSat     = () => <Broadcast size={14} weight="duotone" />;
const IcoPin     = () => <MapPin size={14} weight="duotone" />;
const IcoRefresh = () => <ArrowsClockwise size={14} weight="bold" />;
const IcoShip    = () => <Package size={14} weight="duotone" />;

// ─── Status palette ───────────────────────────────────────────────────────────
const SAT_CFG: Record<string, { bg: string; text: string; dot: string; border: string; label: string }> = {
  compliant: { bg: '#dcfce7', text: '#15803d', dot: '#22c55e', border: '#bbf7d0', label: 'Compliant' },
  risk:      { bg: '#ffedd5', text: '#c2410c', dot: '#f97316', border: '#fde68a', label: 'At Risk'   },
  failed:    { bg: '#fee2e2', text: '#b91c1c', dot: '#ef4444', border: '#fecaca', label: 'Failed'    },
  pending:   { bg: '#dbeafe', text: '#1d4ed8', dot: '#60a5fa', border: '#cce0d6', label: 'Pending'   },
};

// ─── Risk score computation ───────────────────────────────────────────────────
function computeRiskScore(f: FarmerDetail): { score: number; factors: { label: string; points: number; pass: boolean; desc: string }[] } {
  const needsPoly = Number(f.land_area_hectares || 0) > 4;
  const hasPoly = Boolean(f.geometry_geojson && (f.geometry_geojson.type === 'Polygon' || f.geometry_geojson.type === 'MultiPolygon'));
  const factors = [
    { label: 'GPS Recorded',           points: 15, pass: !!(f.gps_latitude && f.gps_longitude),        desc: 'Farm GPS coordinates recorded in the system' },
    { label: 'GPS Verified',           points: 10, pass: !!f.gps_verified,                             desc: 'GPS coordinates manually verified on-ground' },
    { label: 'Article 9 Geometry',     points: 20, pass: !needsPoly || hasPoly,                        desc: needsPoly ? 'Plot >4 ha requires GeoJSON Polygon boundary' : 'Point coordinates valid for plots ≤4 ha' },
    { label: 'Satellite Check Done',   points: 15, pass: f.satellite_status !== 'pending',              desc: 'Sentinel-2 satellite analysis has been run' },
    { label: 'No Deforestation',       points: 25, pass: !f.deforestation_detected,                    desc: 'No forest cover loss detected after Dec 31, 2020' },
    { label: 'Compliant Status',       points: 10, pass: f.satellite_status === 'compliant',            desc: 'Satellite check returned compliant result' },
    { label: 'Certification Present',  points: 5,  pass: !!(f.certification && f.certification.trim()), desc: 'Farmer holds a relevant crop certification' },
  ];
  const score = factors.reduce((sum, fac) => sum + (fac.pass ? fac.points : 0), 0);
  return { score, factors };
}

export default function FarmerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router  = useRouter();
  const { user, loading } = useApp();

  const [farmer,   setFarmer]   = useState<FarmerDetail | null>(null);
  const [shipment, setShipment] = useState<LinkedShipment | null>(null);
  const [fetching, setFetching] = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [running,  setRunning]  = useState(false);
  const [satMsg,   setSatMsg]   = useState<string | null>(null);
  const [drawMode, setDrawMode] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    farmer_id: '', phone: '', survey_number: '', village: '', district: '', certification: '',
  });
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const userId = user?.id;

  const load = useCallback(async () => {
    if (!userId) return;
    setFetching(true); setError(null);
    const { data, error: e } = await supabase
      .from('shipment_farmers')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .is('deleted_at', null)
      .single();
    if (e || !data) { setError('Farmer not found or access denied'); setFetching(false); return; }
    setFarmer(data as FarmerDetail);
    if (data.shipment_id) {
      const { data: sd } = await supabase
        .from('shipments')
        .select('id,shipment_name,product_type,destination_country,status,compliance_score')
        .eq('id', data.shipment_id)
        .single();
      if (sd) setShipment(sd as LinkedShipment);
    }
    setFetching(false);
  }, [userId, id]);

  useEffect(() => {
    const t = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(t);
  }, [load]);

  // Realtime subscription for this single farmer row
  useEffect(() => {
    if (!user?.id || !farmer?.id) return;
    channelRef.current = supabase
      .channel(`farmer-detail-${farmer.id}`)
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'shipment_farmers', filter: `id=eq.${farmer.id}` },
        (payload) => { setFarmer(prev => prev ? { ...prev, ...(payload.new as FarmerDetail) } : prev); }
      ).subscribe();
    return () => { if (channelRef.current) supabase.removeChannel(channelRef.current); };
  }, [user?.id, farmer?.id]);

  async function runSatelliteCheck() {
    if (!farmer || !user?.id) return;
    const uid = user.id;
    setRunning(true); setSatMsg(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/satellite/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ farmerIds: [farmer.id], userId: uid }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setSatMsg(`Error: ${err?.error ?? 'Satellite check failed. Please try again.'}`);
      } else {
        setSatMsg('Satellite check started — status will update automatically via live sync.');
      }
    } catch (e: unknown) {
      setSatMsg(`Error: ${e instanceof Error ? e.message : 'Network error'}`);
    }
    setRunning(false);
  }

  if (loading || fetching) return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 36, height: 36, border: '3px solid #cce0d6', borderTopColor: '#0f4c3a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }}/>
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  if (error || !farmer) return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', padding: 32, fontFamily: "'Inter',system-ui,sans-serif" }}>
      <div style={{ maxWidth: 640, margin: '0 auto', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 14, padding: '16px 20px', fontSize: 14, color: '#b91c1c', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{error ?? 'Farmer not found'}</span>
        <button onClick={() => router.push('/farmers')} style={{ fontSize: 13, color: '#0f4c3a', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>← Back to farmers</button>
      </div>
    </div>
  );

  const satCfg = SAT_CFG[farmer.satellite_status] ?? SAT_CFG.pending;
  const { score: riskScore, factors } = computeRiskScore(farmer);
  const riskColor = riskScore >= 80 ? '#16a34a' : riskScore >= 50 ? '#d97706' : '#ef4444';
  const riskBg    = riskScore >= 80 ? '#f0fdf4' : riskScore >= 50 ? '#fff7ed' : '#fef2f2';
  const riskLabel = riskScore >= 80 ? 'Low Risk' : riskScore >= 50 ? 'Medium Risk' : 'High Risk';

  const C: React.CSSProperties = { background: '#fff', border: '1px solid #e5e4de', borderRadius: 14, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' };

  // Map expects an array of farmers with required fields
  const mapFarmers = [{
    id: farmer.id,
    farmer_name: farmer.farmer_name,
    gps_latitude: farmer.gps_latitude,
    gps_longitude: farmer.gps_longitude,
    land_area_hectares: farmer.land_area_hectares,
    satellite_status: farmer.satellite_status,
    deforestation_detected: farmer.deforestation_detected,
    satellite_checked_at: farmer.satellite_checked_at,
    village: farmer.village,
    district: farmer.district,
    state: farmer.state,
    crop_type: farmer.crop_type,
    shipment_id: farmer.shipment_id,
    geometry_geojson: farmer.geometry_geojson ?? null,
  }];

  const needsPolygon = Number(farmer.land_area_hectares || 0) > 4;
  const hasPolygon = Boolean(farmer.geometry_geojson && farmer.geometry_geojson.type === 'Polygon');

  async function handleSavePolygon(poly: { type: 'Polygon'; coordinates: number[][][] }, centroid: { lat: number; lng: number }, areaHa: number) {
    if (!farmer) return;
    const { error: upErr } = await supabase
      .from('shipment_farmers')
      .update({
        geometry_geojson: poly,
        geometry_type: 'Polygon',
        gps_latitude: centroid.lat,
        gps_longitude: centroid.lng,
        land_area_hectares: areaHa > 0 ? areaHa : farmer.land_area_hectares,
        gps_verified: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', farmer.id);
    if (upErr) {
      setSatMsg(`Polygon save failed (run add_eudr_polygons_and_evidence.sql in Supabase if column missing): ${upErr.message}`);
    } else {
      setFarmer(prev => prev ? { ...prev, geometry_geojson: poly, geometry_type: 'Polygon', gps_latitude: centroid.lat, gps_longitude: centroid.lng, land_area_hectares: areaHa > 0 ? areaHa : prev.land_area_hectares, gps_verified: true } : prev);
      setDrawMode(false);
      setSatMsg('Farm polygon saved — running satellite verification & compliance update automatically.');
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!session?.access_token) return;
        fetch('/api/satellite/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ farmerIds: [farmer.id] }),
        }).catch(() => {});
      });
    }
  }

  function openEditModal() {
    if (!farmer) return;
    setEditForm({
      farmer_id: farmer.farmer_id ?? '',
      phone: farmer.phone ?? '',
      survey_number: farmer.survey_number ?? '',
      village: farmer.village ?? '',
      district: farmer.district ?? '',
      certification: farmer.certification ?? '',
    });
    setEditOpen(true);
  }

  async function saveFarmerEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!farmer) return;
    setSavingEdit(true);
    const { error: upErr } = await supabase
      .from('shipment_farmers')
      .update({
        farmer_id: editForm.farmer_id.trim() || null,
        phone: editForm.phone.trim() || null,
        survey_number: editForm.survey_number.trim() || null,
        village: editForm.village.trim() || null,
        district: editForm.district.trim() || null,
        certification: editForm.certification.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', farmer.id);
    setSavingEdit(false);
    if (upErr) {
      setSatMsg(`Save failed: ${upErr.message}`);
    } else {
      setFarmer(prev => prev ? { ...prev, ...editForm } : prev);
      setEditOpen(false);
      setSatMsg('Plot details updated.');
      if (farmer.shipment_id) {
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (!session?.access_token) return;
          fetch(`/api/shipments/${farmer.shipment_id}/autopilot`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${session.access_token}` },
          }).catch(() => {});
        });
      }
    }
  }

  function handleBoundaryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const text = String(reader.result || '').trim();
        const feats = text.startsWith('<') ? parseKMLText(text) : parseGeoJSONText(text);
        const polyFeat = feats.find(f => f.geometry && (f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon'));
        if (!polyFeat || polyFeat.geometry.type !== 'Polygon') {
          setSatMsg('No Polygon geometry found in uploaded file.');
          return;
        }
        await handleSavePolygon(polyFeat.geometry, { lat: polyFeat.lat, lng: polyFeat.lng }, polyFeat.areaHa);
      } catch {
        setSatMsg('Failed to parse GeoJSON/KML file.');
      }
    };
    reader.readAsText(file);
  }

  const locationStr = [farmer.village, farmer.district, farmer.state].filter(Boolean).join(', ') || '—';

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', fontFamily: "'Inter',system-ui,sans-serif" }}>

      {/* ── Top bar ───────────────────────────────────────────────────────── */}
      <header id="nx-fd-header" style={{ minHeight: 60, background: '#fff', borderBottom: '1px solid #e5e4de', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, padding: '10px 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => router.push('/farmers')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '6px 10px', borderRadius: 8 }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}>
            <IcoBack /> Farmers
          </button>
          <CaretRight size={12} weight="bold" color="#cbd5e1" />
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>{farmer.farmer_name}</h1>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 100, background: satCfg.bg, border: `1px solid ${satCfg.border}`, fontSize: 11, fontWeight: 700, color: satCfg.text }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: satCfg.dot }}/>
            {satCfg.label}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={openEditModal}
            style={{ background: '#fff', color: '#334155', border: '1px solid #cbd5e1', borderRadius: 9, padding: '8px 13px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
            Edit Details
          </button>
          <label style={{ background: '#eaf2ee', color: '#1d4ed8', border: '1px solid #cce0d6', borderRadius: 9, padding: '8px 13px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
            Upload GeoJSON/KML
            <input type="file" accept=".geojson,.json,.kml" onChange={handleBoundaryUpload} style={{ display: 'none' }} />
          </label>
          <button onClick={runSatelliteCheck} disabled={running}
            style={{ display: 'flex', alignItems: 'center', gap: 7, background: running ? '#94a3b8' : '#0f4c3a', color: '#fff', border: 'none', borderRadius: 9, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: running ? 'wait' : 'pointer', boxShadow: running ? 'none' : '0 2px 8px rgba(26,86,219,0.22)', fontFamily: 'inherit', transition: 'all 0.15s' }}>
            {running
              ? <><div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }}/> Running…</>
              : <><IcoSat /> Run Satellite Check</>}
          </button>
        </div>
      </header>

      <div id="nx-fd-pad" style={{ maxWidth: 1200, margin: '0 auto', padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* ── Hero strip ────────────────────────────────────────────────────── */}
        <div id="nx-fd-hero" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
          {[
            { label: 'Land Area',     val: `${Number(farmer.land_area_hectares).toFixed(2)} ha`,                              color: '#0f4c3a', bg: '#eaf2ee' },
            { label: 'GPS Location',  val: `${Number(farmer.gps_latitude).toFixed(4)}, ${Number(farmer.gps_longitude).toFixed(4)}`, color: '#7c3aed', bg: '#f5f3ff' },
            { label: 'Deforestation', val: farmer.deforestation_detected ? 'Detected' : 'None Detected',                     color: farmer.deforestation_detected ? '#b91c1c' : '#15803d', bg: farmer.deforestation_detected ? '#fef2f2' : '#f0fdf4' },
            { label: 'Risk Score',    val: `${riskScore}/100 — ${riskLabel}`,                                                 color: riskColor, bg: riskBg },
          ].map(h => (
            <div key={h.label} style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 14, padding: '14px 18px' }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 6px' }}>{h.label}</p>
              <p style={{ fontSize: 15, fontWeight: 700, color: h.color, margin: 0, lineHeight: 1.3 }}>{h.val}</p>
            </div>
          ))}
        </div>

        {/* ── Main 2-col layout ─────────────────────────────────────────────── */}
        <div id="nx-fd-main" style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16 }}>

          {/* LEFT column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* EUDR >4ha Polygon Mandate Banner */}
            {needsPolygon && !hasPolygon && (
              <div style={{ background: '#fffbeb', border: '1.5px solid #fcd34d', borderRadius: 14, padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <p style={{ margin: '0 0 3px', fontSize: 13, fontWeight: 700, color: '#92400e' }}>EUDR Article 9 Warning: Polygon Required (&gt;4 ha)</p>
                  <p style={{ margin: 0, fontSize: 12, color: '#b45309' }}>This plot is {Number(farmer.land_area_hectares).toFixed(2)} ha. EU TRACES NT rejects single GPS points for plots larger than 4 hectares.</p>
                </div>
                <button type="button" onClick={() => setDrawMode(true)}
                  style={{ padding: '8px 14px', borderRadius: 9, border: 'none', background: '#d97706', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                  Draw Boundary Now →
                </button>
              </div>
            )}

            {/* Map */}
            <div style={{ ...C, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid #f7f7f4', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ color: '#0f4c3a' }}><IcoPin /></div>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Farm Plot Location</p>
                  <span style={{ fontSize: 11, color: '#64748b', marginLeft: 4 }}>{locationStr}</span>
                </div>
                <button type="button" onClick={() => setDrawMode(d => !d)}
                  style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #cce0d6', background: drawMode ? '#0f4c3a' : '#eaf2ee', color: drawMode ? '#fff' : '#0f4c3a', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                  {drawMode ? 'View Map' : hasPolygon ? 'Edit Polygon' : '+ Draw Polygon'}
                </button>
              </div>
              {drawMode ? (
                <div style={{ padding: 14 }}>
                  <PolygonDrawer
                    initialLat={Number(farmer.gps_latitude)}
                    initialLng={Number(farmer.gps_longitude)}
                    initialPolygon={hasPolygon ? (farmer.geometry_geojson as { type: 'Polygon'; coordinates: number[][][] }) : null}
                    height={320}
                    onSave={handleSavePolygon}
                  />
                </div>
              ) : (
                <FarmerMap
                  farmers={mapFarmers}
                  height={320}
                  selectedFarmerId={farmer.id}
                  onFarmerClick={() => {}}
                />
              )}
            </div>

            {/* Satellite section */}
            <div style={{ ...C, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid #f7f7f4', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ color: '#0f4c3a' }}><IcoSat /></div>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Satellite Verification</p>
                </div>
                <button onClick={runSatelliteCheck} disabled={running}
                  style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', background: running ? '#f1f5f9' : '#eaf2ee', border: `1px solid ${running ? '#e2e8f0' : '#cce0d6'}`, borderRadius: 8, fontSize: 12, fontWeight: 700, color: running ? '#94a3b8' : '#0f4c3a', cursor: running ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                  <IcoRefresh />{running ? 'Running…' : 'Re-run Check'}
                </button>
              </div>
              <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {satMsg && (
                  <div style={{ padding: '10px 14px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, fontSize: 13, color: '#15803d' }}>
                    {satMsg}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 200px', padding: '14px 16px', background: satCfg.bg, border: `1px solid ${satCfg.border}`, borderRadius: 12 }}>
                    <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 6px' }}>Current Status</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {farmer.satellite_status === 'pending'
                        ? <span style={{ position: 'relative', display: 'inline-flex', width: 10, height: 10 }}>
                            <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: satCfg.dot, opacity: 0.4, animation: 'nx-ping 1.2s ease infinite' }}/>
                            <span style={{ width: 10, height: 10, borderRadius: '50%', background: satCfg.dot, display: 'inline-flex' }}/>
                          </span>
                        : <span style={{ width: 10, height: 10, borderRadius: '50%', background: satCfg.dot }}/>}
                      <span style={{ fontSize: 15, fontWeight: 700, color: satCfg.text }}>{satCfg.label}</span>
                    </div>
                  </div>
                  <div style={{ flex: '1 1 200px', padding: '14px 16px', background: '#f8fafc', border: '1px solid #e5e4de', borderRadius: 12 }}>
                    <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 6px' }}>Last Checked</p>
                    <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                      {farmer.satellite_checked_at
                        ? new Date(farmer.satellite_checked_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                        : 'Not yet checked'}
                    </p>
                  </div>
                  <div style={{ flex: '1 1 200px', padding: '14px 16px', background: farmer.deforestation_detected ? '#fef2f2' : '#f0fdf4', border: `1px solid ${farmer.deforestation_detected ? '#fecaca' : '#bbf7d0'}`, borderRadius: 12 }}>
                    <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 6px' }}>Deforestation</p>
                    <p style={{ fontSize: 15, fontWeight: 700, color: farmer.deforestation_detected ? '#b91c1c' : '#15803d', margin: 0 }}>
                      {farmer.deforestation_detected ? 'Detected' : 'Clear'}
                    </p>
                  </div>
                </div>
                <p style={{ fontSize: 11, color: '#94a3b8', margin: 0, lineHeight: 1.5 }}>
                  Satellite data source: <strong style={{ color: '#64748b' }}>Sentinel-2</strong>
                  {' · '}EUDR cutoff date: <strong style={{ color: '#64748b' }}>December 31, 2020</strong>
                  {farmer.satellite_checked_at ? `Last checked: ${new Date(farmer.satellite_checked_at).toLocaleDateString('en-IN')}` : 'Pending initial satellite check'}
                </p>
                {farmer.satellite_status === 'pending' && (
                  <div style={{ padding: '10px 14px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, fontSize: 12, color: '#92400e', lineHeight: 1.6 }}>
                    <strong>⏳ Verification in progress</strong> — Satellite analysis typically completes within <strong>5–15 minutes</strong>. In rare cases (cloud cover, satellite pass timing), it may take up to <strong>24–48 hours</strong>. This page will update automatically — no need to refresh.
                  </div>
                )}

              </div>
            </div>

            {/* FAO Whisp + Koltiva 5-Step Risk Decision Tree */}
            <WhispRiskDecisionPanel
              hasValidGeometry={Boolean(
                farmer.gps_latitude &&
                farmer.gps_longitude &&
                (Number(farmer.land_area_hectares || 0) <= 4 || hasPolygon)
              )}
              satelliteStatus={farmer.satellite_status}
              deforestationDetected={Boolean(farmer.deforestation_detected)}
              hasLegalityDocs={Boolean(farmer.survey_number || farmer.plot_number || farmer.certification)}
              onSaveOverride={async (ov: ShadeCoffeeOverride) => {
                const stamp = `[SHADE_OVERRIDE:${ov.reviewedBy}|${ov.supportingDocType || 'field_audit'}|${ov.reviewedAt}] ${ov.evidenceNote}`;
                const mergedNotes = farmer.notes ? `${farmer.notes}\n${stamp}` : stamp;
                await supabase
                  .from('shipment_farmers')
                  .update({ notes: mergedNotes })
                  .eq('id', farmer.id);
                setFarmer((prev) => (prev ? { ...prev, notes: mergedNotes } : prev));
              }}
            />

            {/* Farmer details card */}
            <div style={{ ...C, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid #f7f7f4' }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Farmer Details</p>
              </div>
              <div id="nx-fd-details" style={{ padding: '16px 18px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                {[
                  { label: 'Full Name',      val: farmer.farmer_name },
                  { label: 'Farmer ID',      val: farmer.farmer_id ?? '—' },
                  { label: 'Phone',          val: farmer.phone ?? '—' },
                  { label: 'Crop Type',      val: farmer.crop_type ?? '—' },
                  { label: 'Certification',  val: farmer.certification ?? '—' },
                  { label: 'GPS Latitude',   val: String(farmer.gps_latitude) },
                  { label: 'GPS Longitude',  val: String(farmer.gps_longitude) },
                  { label: 'GPS Verified',   val: farmer.gps_verified ? 'Yes' : 'No', color: farmer.gps_verified ? '#15803d' : '#94a3b8' },
                  { label: 'Land Area',      val: `${farmer.land_area_hectares} ha` },
                  { label: 'Plot Number',    val: farmer.plot_number ?? '—' },
                  { label: 'Survey Number',  val: farmer.survey_number ?? '—' },
                  { label: 'Village',        val: farmer.village ?? '—' },
                  { label: 'District',       val: farmer.district ?? '—' },
                  { label: 'State',          val: farmer.state ?? '—' },
                  { label: 'Added',          val: new Date(farmer.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) },
                  { label: 'Last Updated',   val: new Date(farmer.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) },
                ].map(row => (
                  <div key={row.label}>
                    <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 3px' }}>{row.label}</p>
                    <p style={{ fontSize: 13, fontWeight: 600, color: (row as { color?: string }).color ?? '#0f172a', margin: 0, wordBreak: 'break-word' }}>{row.val}</p>
                  </div>
                ))}
                {farmer.notes && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 3px' }}>Notes</p>
                    <p style={{ fontSize: 13, color: '#475569', margin: 0, lineHeight: 1.6 }}>{farmer.notes}</p>
                  </div>
                )}
              </div>
            </div>

            {Number.isFinite(Number(farmer.gps_latitude)) && Number.isFinite(Number(farmer.gps_longitude)) && (
              <SatelliteTimelineCard
                lat={Number(farmer.gps_latitude)}
                lng={Number(farmer.gps_longitude)}
                farmerName={farmer.farmer_name}
              />
            )}

            <LegalityQuestionnaireCard
              farmerId={farmer.id}
              farmerName={farmer.farmer_name}
              cropType={farmer.crop_type}
            />

            <PlotCaseTrackerCard
              farmerId={farmer.id}
              farmerName={farmer.farmer_name}
            />
          </div>

          {/* RIGHT column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Deforestation risk score panel */}
            <div style={{ ...C, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid #f7f7f4' }}>
                <p style={{ margin: '0 0 2px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Compliance Risk Score</p>
                <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>Based on 6 EUDR compliance factors</p>
              </div>
              <div style={{ padding: '16px 18px' }}>
                {/* Score gauge */}
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 100, height: 100 }}>
                    <svg width="100" height="100" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="#f1f5f9" strokeWidth="10"/>
                      <circle cx="50" cy="50" r="42" fill="none" stroke={riskColor} strokeWidth="10"
                        strokeDasharray={`${2.64 * riskScore} ${264 - 2.64 * riskScore}`}
                        strokeDashoffset="66" strokeLinecap="round"/>
                    </svg>
                    <div style={{ position: 'absolute', textAlign: 'center' }}>
                      <p style={{ fontSize: 20, fontWeight: 800, color: riskColor, margin: 0, lineHeight: 1 }}>{riskScore}</p>
                      <p style={{ fontSize: 9, color: '#94a3b8', margin: 0, fontWeight: 600 }}>/ 100</p>
                    </div>
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: riskColor, margin: '8px 0 0', background: riskBg, display: 'inline-block', padding: '3px 12px', borderRadius: 20 }}>{riskLabel}</p>
                </div>

                {/* Factor checklist */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {factors.map(fac => (
                    <div key={fac.label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 10, background: fac.pass ? '#f0fdf4' : '#fef2f2', border: `1px solid ${fac.pass ? '#bbf7d0' : '#fecaca'}` }}>
                      <div style={{ width: 22, height: 22, borderRadius: '50%', background: fac.pass ? '#22c55e' : '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
                        {fac.pass ? <IcoCheck /> : <IcoX />}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', margin: 0 }}>{fac.label}</p>
                        <p style={{ fontSize: 10, color: '#64748b', margin: 0, lineHeight: 1.4 }}>{fac.desc}</p>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, color: fac.pass ? '#15803d' : '#94a3b8', flexShrink: 0 }}>+{fac.points}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Linked shipment card */}
            {shipment && (
              <div style={{ ...C, overflow: 'hidden' }}>
                <div style={{ padding: '14px 18px', borderBottom: '1px solid #f7f7f4', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ color: '#0f4c3a' }}><IcoShip /></div>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Linked Shipment</p>
                </div>
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 3px' }}>Shipment Name</p>
                    <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>{shipment.shipment_name}</p>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {[
                      { label: 'Product',     val: shipment.product_type },
                      { label: 'Destination', val: shipment.destination_country },
                      { label: 'Status',      val: shipment.status },
                      { label: 'Compliance',  val: `${shipment.compliance_score ?? '—'}%` },
                    ].map(r => (
                      <div key={r.label}>
                        <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 2px' }}>{r.label}</p>
                        <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: 0 }}>{r.val}</p>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => router.push(`/shipments/${shipment.id}`)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 8px rgba(26,86,219,0.3)', marginTop: 4 }}>
                    <IcoShip /> View Full Shipment →
                  </button>
                </div>
              </div>
            )}

            {/* Quick stats */}
            <div style={{ ...C, padding: '16px 18px' }}>
              <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Quick Facts</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  { label: 'GPS Verified',         val: farmer.gps_verified    ? 'Yes' : 'No',                               ok: farmer.gps_verified },
                  { label: 'Deforestation-Free',   val: !farmer.deforestation_detected ? 'Yes' : 'No',                       ok: !farmer.deforestation_detected },
                  { label: 'Satellite Checked',    val: farmer.satellite_status !== 'pending' ? 'Yes' : 'No',                ok: farmer.satellite_status !== 'pending' },
                  { label: 'Certification',        val: farmer.certification ? farmer.certification : 'None',                 ok: !!farmer.certification },
                ].map(r => (
                  <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 10px', background: '#f8fafc', borderRadius: 8 }}>
                    <span style={{ fontSize: 12, color: '#475569', fontWeight: 500 }}>{r.label}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: r.ok ? '#15803d' : '#b91c1c', background: r.ok ? '#f0fdf4' : '#fef2f2', padding: '2px 8px', borderRadius: 6 }}>{r.val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Kisan Digital Passport, Bankable Income Dossier & Farm Khata */}
        <div style={{ marginTop: 20 }}>
          <KisanLedgerPanel farmerId={farmer.id} />
        </div>
      </div>

      {/* ── Enterprise responsive CSS — 5 breakpoints ──────────────────────── */}
      {editOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form onSubmit={saveFarmerEdit} style={{ background: '#fff', borderRadius: 16, padding: 24, maxWidth: 460, width: '100%', boxShadow: '0 20px 50px rgba(15,23,42,0.25)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Edit Plot Details</h2>
              <button type="button" onClick={() => setEditOpen(false)} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: '#64748b' }}>×</button>
            </div>
            {[
              { key: 'farmer_id', label: 'Farmer ID' },
              { key: 'phone', label: 'Phone' },
              { key: 'survey_number', label: 'Survey / Plot No.' },
              { key: 'village', label: 'Village' },
              { key: 'district', label: 'District' },
              { key: 'certification', label: 'Certification' },
            ].map(f => (
              <div key={f.key}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>{f.label}</label>
                <input
                  value={editForm[f.key as keyof typeof editForm]}
                  onChange={e => setEditForm(p => ({ ...p, [f.key]: e.target.value }))}
                  style={{ width: '100%', padding: '8px 10px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 13 }}
                />
              </div>
            ))}
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button type="button" onClick={() => setEditOpen(false)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
              <button type="submit" disabled={savingEdit} style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#0f4c3a', color: '#fff', fontSize: 13, fontWeight: 700, cursor: savingEdit ? 'wait' : 'pointer' }}>{savingEdit ? 'Saving…' : 'Save Changes'}</button>
            </div>
          </form>
        </div>
      )}

      <style>{`
        @keyframes nx-spin { to { transform: rotate(360deg); } }
        @keyframes nx-ping { 75%,100% { transform: scale(2.2); opacity: 0; } }
        * { box-sizing: border-box; }

        /* 1280px+ large desktop */
        @media (min-width: 1280px) {
          #nx-fd-pad { padding: 24px 40px !important; }
        }

        /* 768–1023px tablet landscape */
        @media (max-width: 1023px) {
          #nx-fd-pad  { padding: 16px 20px !important; }
          #nx-fd-main { grid-template-columns: 1fr !important; }
          #nx-fd-hero { grid-template-columns: 1fr 1fr !important; }
        }

        /* 640–767px tablet portrait */
        @media (max-width: 767px) {
          #nx-fd-header  { position: static !important; padding: 10px 14px !important; flex-wrap: wrap !important; gap: 8px !important; }
          #nx-fd-pad     { padding: 12px 12px !important; gap: 12px !important; }
          #nx-fd-hero    { grid-template-columns: 1fr 1fr !important; }
          #nx-fd-details { grid-template-columns: 1fr 1fr !important; }
        }

        /* 480–639px large phone */
        @media (max-width: 639px) {
          #nx-fd-hero    { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          #nx-fd-details { grid-template-columns: 1fr 1fr !important; }
          #nx-fd-pad     { padding: 10px 12px !important; }
        }

        /* 320–479px small phone */
        @media (max-width: 479px) {
          #nx-fd-hero    { grid-template-columns: 1fr !important; gap: 8px !important; }
          #nx-fd-details { grid-template-columns: 1fr !important; }
          #nx-fd-pad     { padding: 8px 10px !important; }
        }
      `}</style>
    </div>
  );
}
