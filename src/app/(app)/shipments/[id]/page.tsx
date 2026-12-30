'use client';

import React, { use, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import {
  CaretLeft,
  UsersThree,
  Sparkle,
  FileText,
  LockSimple,
  CheckCircle,
  Warning,
  XCircle,
  Trash,
  DownloadSimple,
  MagnifyingGlass,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import ShipmentMilestonesBar from '@/components/ShipmentMilestonesBar';
import YieldPlausibilityCard from '@/components/YieldPlausibilityCard';
import { playErrorThud, playSuccessChime } from '@/lib/microFeedback';

const IcoBack    = () => <CaretLeft size={16} weight="bold" />;
const IcoFarmer  = () => <UsersThree size={16} weight="duotone" />;
const IcoAI      = () => <Sparkle size={16} weight="duotone" />;
const IcoCert    = () => <FileText size={16} weight="duotone" />;
const IcoLock    = () => <LockSimple size={28} weight="duotone" color="#94a3b8" />;
const IcoSpark   = () => <Sparkle size={14} weight="duotone" />;
const IcoUsers   = () => <UsersThree size={36} weight="duotone" color="#cbd5e1" />;
const IcoCheck   = () => <CheckCircle size={14} weight="duotone" color="#16a34a" />;
const IcoWarning = () => <Warning size={14} weight="duotone" color="#d97706" />;
const IcoDanger  = () => <XCircle size={14} weight="duotone" color="#dc2626" />;

// ─── Types ────────────────────────────────────────────────────────────────────
interface Shipment {
  id: string;
  user_id: string;
  shipment_name: string | null;
  product_type: string | null;
  destination_country: string | null;
  status: string | null;
  farmer_count: number | null;
  total_land_area: number | null;
  compliance_score: number | null;
  created_at: string;
  updated_at: string | null;
}

interface Farmer {
  id: string;
  farmer_name: string;
  village: string | null;
  land_area_hectares: number | null;
  gps_latitude: number | null;
  gps_longitude: number | null;
  satellite_status: string | null;
  risk_level: string | null;
  created_at: string;
}

interface AIActionItem {
  priority: string;
  title: string;
  detail: string;
  deadline: string;
}

interface AIResult {
  headline: string;
  compliance_score: number;
  risk_level: string;
  summary: string;
  action_items: AIActionItem[];
  ready_to_file_dds: boolean;
  blocking_issues: string[];
  positive_signals: string[];
}

const Skel = ({ h = 14, w = '100%' }: { h?: number; w?: string }) => (
  <div style={{ height: h, width: w, borderRadius: 6, background: 'linear-gradient(90deg,#f1f5f9 25%,#e5e4de 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'nx-shimmer 1.4s ease infinite' }} />
);

const RISK_COLORS: Record<string, [string, string]> = {
  Low:    ['#dcfce7', '#15803d'],
  Medium: ['#fef3c7', '#92400e'],
  High:   ['#fee2e2', '#b91c1c'],
};

const STATUS_COLORS: Record<string, [string, string]> = {
  draft:     ['#f1f5f9', '#475569'],
  active:    ['#dbeafe', '#1e40af'],
  submitted: ['#dcfce7', '#15803d'],
  pending:   ['#fef3c7', '#92400e'],
  rejected:  ['#fee2e2', '#b91c1c'],
};

export default function ShipmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: shipmentId } = use(params);
  const router   = useRouter();
  const { user, loading } = useApp();
  const plan     = user?.plan ?? 'Free';
  const canAI    = plan === 'Pro' || plan === 'Enterprise';

  const [shipment,   setShipment]   = useState<Shipment | null>(null);
  const [farmers,    setFarmers]    = useState<Farmer[]>([]);
  const [shipBusy,   setShipBusy]   = useState(true);
  const [farmBusy,   setFarmBusy]   = useState(true);
  const [notFound,   setNotFound]   = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [linkedDds,  setLinkedDds]  = useState<{ status: string | null; reference_number: string | null } | null>(null);

  const [showAddFarmer,   setShowAddFarmer]   = useState(false);
  const [voiceLinkBusy,   setVoiceLinkBusy]   = useState(false);

  const handleShareVoiceLink = async () => {
    setVoiceLinkBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const res = await fetch(`/api/shipments/${shipmentId}/voice-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not generate voice link');
      if (json.url && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(json.url).catch(() => {});
      }
      playSuccessChime();
      toast.success('1-tap Farmer Voice Link copied! Opening WhatsApp…');
      if (json.whatsappUrl && typeof window !== 'undefined') {
        window.open(json.whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      playErrorThud();
      toast.error(err instanceof Error ? err.message : 'Failed to create voice link');
    } finally {
      setVoiceLinkBusy(false);
    }
  };

  const hasFetched = useRef(false);

  const [activeTab, setActiveTab]   = useState<'farmers' | 'land_docs' | 'advisor' | 'certificate'>('farmers');

  // Farmers filter & search
  const [farmerSearch, setFarmerSearch] = useState('');
  const [farmerStatus, setFarmerStatus] = useState('all');

  // Satellite & Auto-Pilot state
  const [satRunning, setSatRunning]   = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const [actionBanner, setActionBanner] = useState<{ type: 'ok' | 'warn' | 'err'; text: string; ddsUrl?: string } | null>(null);

  // Land Documents state
  const [landDocs, setLandDocs]       = useState<Array<{ id: string; filename: string; created_at: string; format: string | null }>>([]);
  const [docUploading, setDocUploading] = useState(false);
  const [docOcrNote, setDocOcrNote]   = useState<string | null>(null);

  // AI advisor state
  const [aiRunning, setAiRunning]   = useState(false);
  const [aiResult,  setAiResult]    = useState<AIResult | null>(null);
  const [aiError,   setAiError]     = useState('');

  // ── Auth guard ──────────────────────────────────────────────────────────────
  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  // ── Fetch shipment ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user?.id || !shipmentId) return;
    if (hasFetched.current) return;
    hasFetched.current = true;
    const uid = user.id;
    setShipBusy(true);
    supabase
      .from('shipments')
      .select('id,user_id,shipment_name,product_type,destination_country,status,farmer_count,total_land_area,compliance_score,created_at,updated_at')
      .eq('id', shipmentId)
      .eq('user_id', uid)
      .is('deleted_at', null)
      .single()
      .then(({ data, error }) => {
        if (error) {
          if (error.code === 'PGRST116') setNotFound(true);
          else setFetchError(error.message || 'Network connection error while loading shipment.');
        } else if (!data) {
          if (uid) setNotFound(true);
        } else {
          setShipment(data as Shipment);
          // Auto-heal missing compliance score if farmers exist
          if (data.compliance_score === null && data.farmer_count > 0) {
            supabase.auth.getSession().then(({ data: { session } }) => {
              if (session?.access_token) {
                fetch(`/api/shipments/${shipmentId}/analyze`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + session.access_token
                  }
                })
                  .then(r => r.ok ? r.json() : null)
                  .then(json => {
                    if (json && json.compliance_score !== undefined) {
                      setShipment(prev => prev ? { ...prev, compliance_score: json.compliance_score, risk_level: json.risk_level } : null);
                    }
                  })
                  .catch(console.error);
              }
            });
          }
        }
        setShipBusy(false);
      });

    // Load latest linked Due Diligence Statement (DDS) for truthful milestone tracking
    supabase
      .from('dds_submissions')
      .select('status,reference_number')
      .eq('shipment_id', shipmentId)
      .eq('user_id', uid)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data: ddsRow }) => {
        if (ddsRow) {
          setLinkedDds({
            status: (ddsRow.status as string | null) ?? null,
            reference_number: (ddsRow.reference_number as string | null) ?? null,
          });
        } else {
          setLinkedDds(null);
        }
      });
  }, [user?.id, shipmentId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Fetch farmers for this shipment ────────────────────────────────────────
  async function loadFarmers() {
    setFarmBusy(true);
    const { data } = await supabase
      .from('shipment_farmers')
      .select('id,farmer_name,village,land_area_hectares,gps_latitude,gps_longitude,satellite_status,created_at')
      .eq('shipment_id', shipmentId)
      .is('deleted_at', null)
      .order('farmer_name', { ascending: true });
    setFarmers((data ?? []) as Farmer[]);
    setFarmBusy(false);
  }

  async function loadShipment() {
    if (!user?.id) return;
    const { data } = await supabase
      .from('shipments')
      .select('id,user_id,shipment_name,product_type,destination_country,status,farmer_count,total_land_area,compliance_score,created_at,updated_at')
      .eq('id', shipmentId)
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .single();
    if (data) setShipment(data as Shipment);
  }

  useEffect(() => {
    if (!user?.id || !shipmentId) return;
    loadFarmers();
    loadLandDocs();
  }, [user?.id, shipmentId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadLandDocs() {
    if (!user?.id) return;
    const { data } = await supabase
      .from('documents')
      .select('id,filename,created_at,format')
      .eq('user_id', user.id)
      .eq('document_type', 'Land Record')
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
    setLandDocs((data ?? []) as Array<{ id: string; filename: string; created_at: string; format: string | null }>);
  }

  async function handleVerifySatellite() {
    if (farmers.length === 0) return;
    setSatRunning(true);
    setActionBanner(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Session expired. Please sign in again.');
      const res = await fetch('/api/satellite/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ farmerIds: farmers.map(f => f.id) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Satellite verification failed');
      await Promise.all([loadFarmers(), loadShipment()]);
      if (json.warning) {
        setActionBanner({ type: 'warn', text: json.warning });
      } else {
        setActionBanner({ type: 'ok', text: json.message || 'Satellite verification completed.' });
      }
    } catch (e: unknown) {
      setActionBanner({ type: 'err', text: e instanceof Error ? e.message : 'Satellite verification failed' });
    } finally {
      setSatRunning(false);
    }
  }

  async function handleRunAutopilot() {
    setAutoRunning(true);
    setActionBanner(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Session expired. Please sign in again.');
      const res = await fetch('/api/autonomous/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ shipmentId, autoSubmitTraces: false }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Auto-Pilot failed');
      await Promise.all([loadFarmers(), loadShipment()]);
      const msg = json.outcome === 'READY_OR_SUBMITTED'
        ? `Auto-Pilot complete (${json.complianceScore}% score). DDS ${json.referenceNumber || ''} drafted.`
        : `Auto-Pilot finished (${json.complianceScore ?? 0}% score). ${json.remediationTasks?.length ?? 0} plot(s) need attention.`;
      setActionBanner({
        type: json.outcome === 'READY_OR_SUBMITTED' ? 'ok' : 'warn',
        text: msg,
        ddsUrl: json.passportUrl || undefined,
      });
    } catch (e: unknown) {
      setActionBanner({ type: 'err', text: e instanceof Error ? e.message : 'Auto-Pilot failed' });
    } finally {
      setAutoRunning(false);
    }
  }

  async function handleDeleteFarmer(farmerId: string, farmerName: string) {
    if (!user?.id) return;
    toast.warning(`Remove "${farmerName}" from this shipment?`, {
      action: {
        label: 'Remove',
        onClick: async () => {
          const { error: delErr } = await supabase
            .from('shipment_farmers')
            .update({ deleted_at: new Date().toISOString() })
            .eq('id', farmerId)
            .eq('user_id', user.id);
          if (delErr) { toast.error(delErr.message); return; }
          setFarmers(prev => prev.filter(f => f.id !== farmerId));
          toast.success(`Removed "${farmerName}"`);
        },
      },
    });
  }

  function exportFarmersCsv() {
    if (farmers.length === 0) return;
    const headers = ['Farmer Name', 'Village', 'Latitude', 'Longitude', 'Area (ha)', 'Satellite Status', 'Risk'];
    const rows = farmers.map(f => [
      `"${(f.farmer_name || '').replace(/"/g, '""')}"`,
      `"${(f.village || '').replace(/"/g, '""')}"`,
      f.gps_latitude ?? '',
      f.gps_longitude ?? '',
      f.land_area_hectares ?? '',
      f.satellite_status ?? 'pending',
      f.risk_level ?? 'Low',
    ].join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(shipment?.shipment_name || 'shipment').replace(/[^a-z0-9]/gi, '_')}_farmers.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported farmers CSV');
  }

  async function handleLandDocUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;
    setDocUploading(true);
    setDocOcrNote(null);
    try {
      let ocrSummary = '';
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        const base64: string = await new Promise((resolve, reject) => {
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsDataURL(file);
        });
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          const ocrRes = await fetch('/api/eudr/ocr-land-record', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ imageBase64: base64, mimeType: file.type }),
          });
          if (ocrRes.ok) {
            const ocrJson = await ocrRes.json();
            const ex = ocrJson.extracted;
            if (ex) {
              ocrSummary = `OCR verified: ${ex.documentType || 'Land Record'}${ex.ownerName ? ` · Owner: ${ex.ownerName}` : ''}${ex.normalizedAreaHectares ? ` · ${ex.normalizedAreaHectares} ha` : ''}`;
            }
          }
        }
      }

      const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
      const { error: insErr } = await supabase.from('documents').insert({
        user_id: user.id,
        filename: file.name,
        document_type: 'Land Record',
        size: file.size,
        format: ext,
        url: `shipment://${shipmentId}/${encodeURIComponent(file.name)}`,
      });
      if (insErr) throw insErr;

      await loadLandDocs();
      setDocOcrNote(ocrSummary || `Uploaded "${file.name}" and linked to your EUDR compliance records.`);
    } catch (err: unknown) {
      setDocOcrNote(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setDocUploading(false);
      e.target.value = '';
    }
  }

  // ── Run AI analysis ─────────────────────────────────────────────────────────
  async function runAIAnalysis() {
    if (!canAI) return;
    setAiRunning(true);
    setAiError('');
    setAiResult(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setAiError('Session expired. Please refresh the page and try again.');
        return;
      }
      const res = await fetch(
        `/api/shipments/${shipmentId}/analyze`,
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + session.access_token,
            'Content-Type': 'application/json',
          },
        }
      );
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const json = await res.json();
      setAiResult(json as AIResult);
      setShipment(prev => prev ? { ...prev, compliance_score: json.compliance_score, risk_level: json.risk_level } : null);
    } catch (e: unknown) {
      setAiError(e instanceof Error ? e.message : 'AI analysis failed. Please try again.');
    } finally {
      setAiRunning(false);
    }
  }

  // ─── Derived ────────────────────────────────────────────────────────────────
  const score      = shipment?.compliance_score ?? null;
  const scoreColor = score === null ? '#94a3b8' : score >= 80 ? '#16a34a' : score >= 50 ? '#d97706' : '#dc2626';
  const [sBg, sFg] = STATUS_COLORS[shipment?.status ?? 'draft'] ?? STATUS_COLORS.draft;

  const C: React.CSSProperties = { background: '#fff', border: '1px solid #e5e4de', borderRadius: 14, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' };
  const TAB_BTN = (active: boolean): React.CSSProperties => ({
    display: 'flex', alignItems: 'center', gap: 7,
    padding: '8px 18px', borderRadius: 9, border: 'none', cursor: 'pointer',
    fontSize: 13, fontWeight: 600, fontFamily: 'inherit', transition: 'all 0.15s',
    background: active ? '#0f4c3a' : 'transparent',
    color: active ? '#fff' : '#64748b',
    boxShadow: active ? '0 2px 10px rgba(26,86,219,0.3)' : 'none',
  });

  // ─── Loading / error states ──────────────────────────────────────────────────
  if (loading || shipBusy) return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #cce0d6', borderTopColor: '#0f4c3a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
  if (!user) return null;

  if (fetchError) return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter',system-ui,sans-serif" }}>
      <div style={{ textAlign: 'center', maxWidth: 420, padding: 24 }}>
        <p style={{ fontSize: 15, fontWeight: 700, color: '#b91c1c', margin: '0 0 8px' }}>Connection interrupted</p>
        <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>{fetchError}</p>
        <button onClick={() => window.location.reload()}
          style={{ padding: '10px 22px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
          Retry
        </button>
      </div>
    </div>
  );

  if (notFound) return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter',system-ui,sans-serif" }}>
      <div style={{ textAlign: 'center' }}>
        <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 8px' }}>Shipment not found</p>
        <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 20px' }}>This shipment may have been deleted or you don&apos;t have access.</p>
        <button onClick={() => router.push('/shipments/list')}
          style={{ padding: '10px 22px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
          ← Back to shipments
        </button>
      </div>
      <style>{`*{box-sizing:border-box}`}</style>
    </div>
  );

  // ─── Main render ────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', fontFamily: "'Inter',system-ui,sans-serif" }}>

      {/* ── Topbar ──────────────────────────────────────────────────────────── */}
      <header id="nx-ship-header" style={{ minHeight: 60, background: '#fff', borderBottom: '1px solid #e5e4de', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, padding: '10px 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => router.push('/shipments/list')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: '1.5px solid #e2e8f0', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600, color: '#475569', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}
            onMouseEnter={e => { const el = e.currentTarget; el.style.background = '#f8fafc'; el.style.borderColor = '#0f4c3a'; el.style.color = '#0f4c3a'; }}
            onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'none'; el.style.borderColor = '#e2e8f0'; el.style.color = '#475569'; }}>
            <IcoBack /> Shipments
          </button>
          {shipBusy
            ? <Skel h={16} w="160px" />
            : <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>{shipment?.shipment_name ?? 'Untitled shipment'}</h1>
          }
        </div>
        {!shipBusy && shipment && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button onClick={() => router.push(`/shipments/${shipmentId}/farmers/add`)}
              style={{ padding: '6px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, background: '#fff', fontSize: 12, fontWeight: 600, color: '#334155', cursor: 'pointer', fontFamily: 'inherit' }}>
              + Add Farm
            </button>
            <button onClick={() => router.push(`/shipments/import?shipment=${shipmentId}`)}
              style={{ padding: '6px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, background: '#fff', fontSize: 12, fontWeight: 600, color: '#334155', cursor: 'pointer', fontFamily: 'inherit' }}>
              Import Farms
            </button>
            <button onClick={() => { void handleShareVoiceLink(); }} disabled={voiceLinkBusy}
              title="Copy & share a zero-login 1-tap Voice + GPS link for farmers via WhatsApp"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', border: '1.5px solid #86efac', borderRadius: 8, background: '#f0fdf4', fontSize: 12, fontWeight: 700, color: '#166534', cursor: voiceLinkBusy ? 'wait' : 'pointer', fontFamily: 'inherit' }}>
              <WhatsappLogo size={14} weight="fill" /> {voiceLinkBusy ? 'Creating Link…' : 'Farmer Voice Link'}
            </button>
            {farmers.length > 0 && (
              <>
                <button onClick={handleVerifySatellite} disabled={satRunning || autoRunning}
                  style={{ padding: '6px 12px', border: '1.5px solid #cce0d6', borderRadius: 8, background: '#eaf2ee', fontSize: 12, fontWeight: 600, color: '#0f4c3a', cursor: satRunning ? 'wait' : 'pointer', fontFamily: 'inherit' }}>
                  {satRunning ? 'Checking Satellite…' : 'Verify Satellite'}
                </button>
                <button onClick={handleRunAutopilot} disabled={autoRunning || satRunning}
                  style={{ padding: '6px 12px', border: 'none', borderRadius: 8, background: '#0b3b2d', fontSize: 12, fontWeight: 700, color: '#fff', cursor: autoRunning ? 'wait' : 'pointer', fontFamily: 'inherit' }}>
                  {autoRunning ? 'Running Auto-Pilot…' : 'Auto-Pilot'}
                </button>
              </>
            )}
            <button onClick={() => router.push(`/dds/new?shipment_id=${shipmentId}`)}
              style={{ padding: '6px 12px', border: 'none', borderRadius: 8, background: '#0f4c3a', fontSize: 12, fontWeight: 700, color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
              Create EU Filing →
            </button>
            <span style={{ fontSize: 11, fontWeight: 700, background: sBg, color: sFg, padding: '3px 10px', borderRadius: 20, textTransform: 'capitalize' }}>
              {shipment.status ?? 'draft'}
            </span>
          </div>
        )}
      </header>

      <div id="nx-ship-pad" style={{ padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* ── Hero stats strip ───────────────────────────────────────────────── */}
        <div id="nx-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
          {[
            {
              label: 'Commodity',
              value: shipBusy ? null : (shipment?.product_type ?? '—'),
              sub: 'Product type',
            },
            {
              label: 'Destination',
              value: shipBusy ? null : (shipment?.destination_country ?? '—'),
              sub: 'Export market',
            },
            {
              label: 'Farmers',
              value: shipBusy ? null : String(shipment?.farmer_count ?? farmers.length),
              sub: 'Registered',
            },
            {
              label: 'Compliance',
              value: shipBusy ? null : (score !== null ? `${score}%` : 'Pending'),
              sub: 'EUDR score',
              color: scoreColor,
            },
          ].map(({ label, value, sub, color }) => (
            <div key={label} style={{ ...C, padding: '14px 18px' }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 6px' }}>{label}</p>
              {value === null
                ? <Skel h={22} w="70%" />
                : <p style={{ fontSize: 20, fontWeight: 800, color: color ?? '#0f172a', margin: '0 0 2px', letterSpacing: '-0.02em' }}>{value}</p>
              }
              <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{sub}</p>
            </div>
          ))}
        </div>

        {/* ── Anti-laundering yield plausibility check ───────────────────────── */}
        {!shipBusy && shipment && (
          <YieldPlausibilityCard
            productType={shipment.product_type}
            totalAreaHa={
              farmers.reduce((sum, f) => sum + (Number(f.land_area_hectares) || 0), 0) ||
              Number(shipment.total_land_area || 0)
            }
          />
        )}

        {/* ── Action status banner ────────────────────────────────────────────── */}
        {actionBanner && (
          <div style={{
            padding: '12px 16px',
            borderRadius: 12,
            border: `1px solid ${actionBanner.type === 'ok' ? '#bbf7d0' : actionBanner.type === 'warn' ? '#fde68a' : '#fecaca'}`,
            background: actionBanner.type === 'ok' ? '#f0fdf4' : actionBanner.type === 'warn' ? '#fffbeb' : '#fef2f2',
            color: actionBanner.type === 'ok' ? '#166534' : actionBanner.type === 'warn' ? '#92400e' : '#b91c1c',
            fontSize: 13,
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}>
            <span>{actionBanner.text}</span>
            {actionBanner.ddsUrl && (
              <a href={actionBanner.ddsUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12, fontWeight: 700, color: '#0f4c3a', textDecoration: 'underline' }}>
                View Passport →
              </a>
            )}
          </div>
        )}

        {/* ── State-aware 5-milestone due diligence tracker ────────────────── */}
        {shipment && (
          <ShipmentMilestonesBar
            input={{
              id: shipment.id,
              shipment_name: shipment.shipment_name ?? undefined,
              status: shipment.status,
              farmer_count: farmers.length || shipment.farmer_count || 0,
              compliance_score: shipment.compliance_score,
              missing_geolocation_count: farmers.filter(
                (f) => f.gps_latitude == null || f.gps_longitude == null || Number.isNaN(Number(f.gps_latitude)) || Number.isNaN(Number(f.gps_longitude))
              ).length,
              satellite_pending_count: farmers.filter((f) => String(f.satellite_status || '').toLowerCase() === 'pending').length,
              satellite_failed_count: farmers.filter((f) => String(f.satellite_status || '').toLowerCase() === 'failed').length,
              deforestation_risk_count: farmers.filter(
                (f) => String(f.satellite_status || '').toLowerCase() === 'risk' || String(f.risk_level || '').toLowerCase() === 'high'
              ).length,
              dds_status: linkedDds?.status ?? null,
              dds_reference_number: linkedDds?.reference_number ?? null,
            }}
          />
        )}

        {/* ── Tab bar ───────────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 12, padding: 4, display: 'flex', gap: 2, width: 'fit-content', flexWrap: 'wrap', boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
          <button style={TAB_BTN(activeTab === 'farmers')} onClick={() => setActiveTab('farmers')}>
            <IcoFarmer /> Farmers ({farmers.length})
          </button>
          <button style={TAB_BTN(activeTab === 'land_docs')} onClick={() => setActiveTab('land_docs')}>
            <IcoCert /> Land Docs ({landDocs.length})
          </button>
          <button style={TAB_BTN(activeTab === 'advisor')} onClick={() => setActiveTab('advisor')}>
            <IcoAI /> AI Advisor
          </button>
          <button style={TAB_BTN(activeTab === 'certificate')} onClick={() => setActiveTab('certificate')}>
            <IcoCert /> Certificate
          </button>
        </div>

        {/* ── Tab content ────────────────────────────────────────────────────── */}

        {/* ── FARMERS TAB ──────────────────────────────────────────────────── */}
        {activeTab === 'farmers' && (
          <div style={{ ...C, overflow: 'hidden' }}>
            {farmBusy ? (
              <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[1,2,3,4].map(i => <Skel key={i} h={44} />)}
              </div>
            ) : farmers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 24px' }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}><IcoUsers /></div>
                <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 6px' }}>No farmers yet</p>
                <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 20px' }}>
                  No farmers added yet. Upload a CSV or add manually.
                </p>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button onClick={() => router.push(`/shipments/import?shipment=${shipmentId}`)}
                    style={{ background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontSize: 14, fontWeight: 500, fontFamily: 'inherit' }}>
                    Upload CSV
                  </button>
                  <button onClick={() => setShowAddFarmer(true)}
                    style={{ background: '#fff', color: '#0f4c3a', border: '1px solid #0f4c3a', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontSize: 14, fontWeight: 500, fontFamily: 'inherit' }}>
                    Add Farmer
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Search, filter & export toolbar */}
                <div style={{ padding: '12px 20px', borderBottom: '1px solid #f7f7f4', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', background: '#fff' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 220 }}>
                    <div style={{ position: 'relative', flex: 1, maxWidth: 280 }}>
                      <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', display: 'flex' }}>
                        <MagnifyingGlass size={14} weight="duotone" />
                      </span>
                      <input
                        placeholder="Search farmer or village…"
                        value={farmerSearch}
                        onChange={e => setFarmerSearch(e.target.value)}
                        style={{ width: '100%', padding: '7px 10px 7px 30px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12, outline: 'none' }}
                      />
                    </div>
                    <select
                      value={farmerStatus}
                      onChange={e => setFarmerStatus(e.target.value)}
                      style={{ padding: '7px 10px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12, background: '#fff', color: '#334155' }}
                    >
                      <option value="all">All Status</option>
                      <option value="compliant">Compliant</option>
                      <option value="pending">Pending</option>
                      <option value="risk">At Risk</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>
                  <button
                    onClick={exportFarmersCsv}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', border: '1px solid #e2e8f0', borderRadius: 8, background: '#f8fafc', fontSize: 12, fontWeight: 600, color: '#334155', cursor: 'pointer' }}
                  >
                    <DownloadSimple size={14} weight="duotone" /> Export CSV
                  </button>
                </div>

                {/* Table header */}
                <div id="nx-farm-thead" style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 90px 44px', padding: '10px 20px', background: '#fafbfd', borderBottom: '1px solid #f7f7f4', gap: 8 }}>
                  {['Farmer','Village','Area (ha)','Satellite','Risk',''].map((h, i) => (
                    <span key={i} style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</span>
                  ))}
                </div>
                {farmers
                  .filter(f => {
                    const q = farmerSearch.trim().toLowerCase();
                    const matchQ = !q || f.farmer_name.toLowerCase().includes(q) || (f.village ?? '').toLowerCase().includes(q);
                    const matchS = farmerStatus === 'all' || (f.satellite_status ?? 'pending') === farmerStatus;
                    return matchQ && matchS;
                  })
                  .map(f => {
                  const [rBg, rFg] = RISK_COLORS[f.risk_level ?? 'Low'] ?? RISK_COLORS.Low;
                  const satOk = f.satellite_status === 'compliant' || f.satellite_status === 'clear' || f.satellite_status === 'passed';
                  const satIcon = satOk ? <IcoCheck /> : f.satellite_status === 'pending' ? <IcoWarning /> : <IcoDanger />;
                  const satColor = satOk ? '#16a34a' : f.satellite_status === 'pending' ? '#d97706' : '#dc2626';
                  return (
                    <div key={f.id} id="nx-farm-row"
                      style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 90px 44px', padding: '12px 20px', gap: 8, borderBottom: '1px solid #f8fafc', alignItems: 'center', transition: 'background 0.1s', cursor: 'pointer' }}
                      onClick={() => router.push(`/farmers/${f.id}`)}
                      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#f8fafc'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: 13, fontWeight: 600, color: '#141815', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.farmer_name}</p>
                        <span className="nx-mobile-only" style={{ fontSize: 10.5, color: satColor, fontWeight: 600, textTransform: 'capitalize', marginTop: 2 }}>
                          {f.satellite_status ?? 'pending'}
                        </span>
                      </div>
                      <span style={{ fontSize: 12, color: '#475569' }}>{f.village ?? '—'}</span>
                      <span style={{ fontSize: 12, color: '#475569' }}>{f.land_area_hectares != null ? f.land_area_hectares.toFixed(2) : '—'}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: satColor }}>
                        {satIcon}
                        <span style={{ textTransform: 'capitalize' }}>{f.satellite_status ?? 'pending'}</span>
                      </span>
                      <span style={{ display: 'inline-block', padding: '3px 10px', background: rBg, color: rFg, borderRadius: 20, fontSize: 11, fontWeight: 700, width: 'fit-content' }}>
                        {f.risk_level ?? 'Low'}
                      </span>
                      <button
                        onClick={e => { e.stopPropagation(); handleDeleteFarmer(f.id, f.farmer_name); }}
                        title="Remove farmer"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 7, border: '1px solid #fecaca', background: '#fff', color: '#dc2626', cursor: 'pointer' }}
                      >
                        <Trash size={13} weight="duotone" />
                      </button>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}

        {/* ── AI ADVISOR TAB ───────────────────────────────────────────────── */}
        {activeTab === 'advisor' && (
          <div>
            {canAI ? (
              /* Pro/Enterprise: show AI analysis tool */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ ...C, padding: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 6px' }}>AI Compliance Advisor</h2>
                      <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
                        Analyses your shipment data against EUDR requirements and generates a compliance risk report.
                      </p>
                    </div>
                    <button onClick={runAIAnalysis} disabled={aiRunning}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 22px', background: aiRunning ? '#94a3b8' : 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: aiRunning ? 'not-allowed' : 'pointer', fontFamily: 'inherit', flexShrink: 0, boxShadow: aiRunning ? 'none' : '0 2px 10px rgba(124,58,237,0.35)', transition: 'all 0.15s' }}>
                      {aiRunning
                        ? <><AiSpinner /> Analysing…</>
                        : <><IcoSpark /> Run AI compliance analysis</>
                      }
                    </button>
                  </div>
                </div>

                {aiError && (
                  <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '14px 18px', fontSize: 13, color: '#b91c1c' }}>
                    {aiError}
                  </div>
                )}

                {aiResult && (() => {
                  const actionItems = Array.isArray(aiResult.action_items)  ? aiResult.action_items  : [];
                  const blocking    = Array.isArray(aiResult.blocking_issues) ? aiResult.blocking_issues : [];
                  const positive    = Array.isArray(aiResult.positive_signals) ? aiResult.positive_signals : [];
                  const score       = Number(aiResult.compliance_score);
                  const scoreColor  = score >= 80 ? '#16a34a' : score >= 50 ? '#d97706' : '#dc2626';
                  const dds         = aiResult.ready_to_file_dds;
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                      {/* Headline + score + DDS readiness */}
                      <div style={{ ...C, padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                        <div>
                          <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.01em' }}>{String(aiResult.headline ?? '')}</h3>
                          <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 8px' }}>Risk level: <strong style={{ color: String(aiResult.risk_level) === 'Low' ? '#16a34a' : String(aiResult.risk_level) === 'Medium' ? '#d97706' : '#dc2626' }}>{String(aiResult.risk_level ?? '')}</strong></p>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: dds ? '#dcfce7' : '#fef3c7', color: dds ? '#15803d' : '#92400e' }}>
                            {dds ? '✓ Ready to file DDS' : '⚠ Not ready to file DDS'}
                          </span>
                        </div>
                        <div style={{ textAlign: 'center', flexShrink: 0 }}>
                          <div style={{ fontSize: 32, fontWeight: 900, color: scoreColor, letterSpacing: '-0.03em' }}>
                            {score}%
                          </div>
                          <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Compliance</div>
                        </div>
                      </div>

                      {/* Summary */}
                      <div style={{ ...C, padding: '20px 24px' }}>
                        <p style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 10px' }}>Summary</p>
                        <p style={{ fontSize: 14, color: '#334155', lineHeight: 1.65, margin: 0 }}>{String(aiResult.summary ?? '')}</p>
                      </div>

                      {/* Blocking issues */}
                      {blocking.length > 0 && (
                        <div style={{ ...C, padding: '20px 24px', border: '1px solid #fecaca', background: '#fff7f7' }}>
                          <p style={{ fontSize: 11, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 12px' }}>Blocking issues</p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {blocking.map((issue: string, i: number) => (
                              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                                <span style={{ flexShrink: 0, marginTop: 1 }}><IcoDanger /></span>
                                <p style={{ fontSize: 13, color: '#7f1d1d', lineHeight: 1.55, margin: 0 }}>{String(issue)}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Positive signals */}
                      {positive.length > 0 && (
                        <div style={{ ...C, padding: '20px 24px', border: '1px solid #bbf7d0', background: '#f0fdf4' }}>
                          <p style={{ fontSize: 11, fontWeight: 700, color: '#15803d', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 12px' }}>Positive signals</p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {positive.map((signal: string, i: number) => (
                              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                                <span style={{ flexShrink: 0, marginTop: 1 }}><IcoCheck /></span>
                                <p style={{ fontSize: 13, color: '#14532d', lineHeight: 1.55, margin: 0 }}>{String(signal)}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Action items */}
                      {actionItems.length > 0 && (
                        <div style={{ ...C, padding: '20px 24px' }}>
                          <p style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 12px' }}>Action items</p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {actionItems.map((item: AIActionItem, i: number) => {
                              const pStr   = String(item.priority ?? '');
                              const pColor = pStr === 'High' ? '#dc2626' : pStr === 'Medium' ? '#d97706' : '#16a34a';
                              const pBg    = pStr === 'High' ? '#fee2e2' : pStr === 'Medium' ? '#fef3c7' : '#dcfce7';
                              return (
                                <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', background: '#fafbfd', borderRadius: 10, border: '1px solid #f7f7f4' }}>
                                  <span style={{ flexShrink: 0, marginTop: 2, width: 20, height: 20, borderRadius: '50%', background: '#eaf2ee', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800, color: '#0f4c3a' }}>{i + 1}</span>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                                      <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{String(item.title ?? '')}</span>
                                      {pStr && (
                                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: pBg, color: pColor, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{pStr}</span>
                                      )}
                                    </div>
                                    <p style={{ fontSize: 12, color: '#475569', lineHeight: 1.55, margin: '0 0 4px' }}>{String(item.detail ?? '')}</p>
                                    {item.deadline && (
                                      <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>Deadline: {String(item.deadline)}</p>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {!aiResult && !aiRunning && !aiError && (
                  <div style={{ ...C, padding: '48px 24px', textAlign: 'center' }}>
                    <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                      <IcoAI />
                    </div>
                    <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 6px' }}>Ready to analyse</p>
                    <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>Click &ldquo;Run AI compliance analysis&rdquo; to get your EUDR risk report</p>
                  </div>
                )}
              </div>
            ) : (
              /* Free/Basic: upgrade gate */
              <div style={{ ...C, padding: '56px 24px', textAlign: 'center' }}>
                <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#f8fafc', border: '1.5px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
                  <IcoLock />
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 8px', letterSpacing: '-0.01em' }}>
                  AI Compliance Advisor — Available on Pro plan
                </h3>
                <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 24px', maxWidth: 360, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.6 }}>
                  Upgrade to Pro to unlock AI-powered EUDR compliance analysis, risk summaries, and actionable recommendations for each shipment.
                </p>
                <button onClick={() => router.push('/plans')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 28px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(15,76,58,0.24)' }}>
                  Upgrade to Pro →
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── LAND DOCS TAB ────────────────────────────────────────────────── */}
        {activeTab === 'land_docs' && (
          <div style={{ ...C, padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <div>
                <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 4px' }}>Land Tenure &amp; Legality Documents</h2>
                <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>
                  Upload RTC / 7-12 extracts, Khasra/Khatauni, or Land Lease Deeds. Uploaded documents count toward your EU Filing check.
                </p>
              </div>
              <label style={{
                padding: '9px 16px',
                borderRadius: 9,
                background: docUploading ? '#94a3b8' : '#0f4c3a',
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
                cursor: docUploading ? 'wait' : 'pointer',
              }}>
                {docUploading ? 'Uploading & Scanning…' : '+ Upload Land Document'}
                <input type="file" accept="image/*,.pdf" onChange={handleLandDocUpload} disabled={docUploading} style={{ display: 'none' }} />
              </label>
            </div>

            {docOcrNote && (
              <div style={{ padding: '10px 14px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', fontSize: 12, marginBottom: 14 }}>
                {docOcrNote}
              </div>
            )}

            {landDocs.length === 0 ? (
              <div style={{ padding: '32px 16px', textAlign: 'center', background: '#f8fafc', borderRadius: 12, border: '1px dashed #cbd5e1', color: '#64748b', fontSize: 13 }}>
                No land documents uploaded yet. Upload an RTC, 7/12 extract, or deed above.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {landDocs.map(d => (
                  <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: 10, background: '#fff' }}>
                    <div>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{d.filename}</p>
                      <p style={{ margin: '2px 0 0', fontSize: 11, color: '#64748b' }}>
                        {d.format || 'FILE'} · Uploaded {new Date(d.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: '#dcfce7', color: '#15803d' }}>
                      Attached
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── CERTIFICATE TAB ──────────────────────────────────────────────── */}
        {activeTab === 'certificate' && (
          <div style={{ ...C, padding: '24px' }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 6px' }}>EUDR Due Diligence Statement</h2>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>
              Generate your DDS certificate for this shipment to submit via EU TRACES NT.
            </p>
            <button onClick={() => router.push(`/dds?shipment=${shipmentId}`)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 22px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 10px rgba(15,76,58,0.22)' }}>
              <IcoCert /> Generate DDS certificate
            </button>
          </div>
        )}

      </div>

      <style>{`
        @keyframes nx-spin    { to { transform: rotate(360deg); } }
        @keyframes nx-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        * { box-sizing: border-box; }

        @media (min-width: 1280px) {
          #nx-ship-pad { padding: 24px 40px !important; }
        }
        @media (max-width: 1023px) {
          #nx-ship-pad   { padding: 16px 20px !important; }
          #nx-stats-grid { grid-template-columns: repeat(2,1fr) !important; }
          #nx-ship-header{ padding: 10px 20px !important; height: auto !important; flex-wrap: wrap !important; gap: 8px !important; }
        }
        @media (max-width: 767px) {
          #nx-ship-pad   { padding: 12px 12px !important; }
          #nx-stats-grid { grid-template-columns: repeat(2,1fr) !important; gap: 8px !important; }
          #nx-ship-header{ position: static !important; padding: 10px 14px !important; flex-wrap: wrap !important; gap: 8px !important; }
          #nx-farm-thead,
          #nx-farm-row   { grid-template-columns: minmax(0,1.6fr) minmax(0,0.9fr) 68px 32px !important; padding: 10px 10px !important; gap: 6px !important; }
          #nx-farm-thead > span:nth-child(3),
          #nx-farm-row   > span:nth-child(3),
          #nx-farm-thead > span:nth-child(4),
          #nx-farm-row   > span:nth-child(4) { display: none !important; }
        }
        @media (max-width: 479px) {
          #nx-stats-grid { grid-template-columns: 1fr 1fr !important; }
          #nx-farm-thead,
          #nx-farm-row   { grid-template-columns: minmax(0,1.8fr) 64px 30px !important; }
          #nx-farm-thead > span:nth-child(2),
          #nx-farm-row   > span:nth-child(2) { display: none !important; }
        }
      `}</style>
    </div>
  );
}

function AiSpinner() {
  return (
    <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', flexShrink: 0 }} />
  );
}
