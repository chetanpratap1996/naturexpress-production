'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import Papa from 'papaparse';

// ─── Types ────────────────────────────────────────────────────────────────────
interface ParsedFarmer {
  farmer_name: string;
  village: string;
  district: string;
  state: string;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  plot_number: string;
  survey_number: string;
  phone: string;
  crop_type: string;
  gps_verified: boolean;
  satellite_status: 'pending' | 'compliant' | 'risk' | 'failed';
  deforestation_detected: boolean;
}

// ─── SVG Icons (no lucide-react) ─────────────────────────────────────────────
const IcoUp    = () => <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const IcoDown  = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const IcoFile  = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>;
const IcoOk    = () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoErr   = () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
const IcoBack  = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>;
const IcoShip  = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="1" y="3" width="15" height="13" rx="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;

// ─── CSV template ─────────────────────────────────────────────────────────────
const CSV_TEMPLATE = `Farmer Name,Village,District,State,GPS Latitude,GPS Longitude,Land Area (Hectares),Plot Number,Survey Number,Phone,Crop Type
Rajesh Kumar,Kadakola,Chikmagalur,Karnataka,13.3161,75.7720,2.5,Plot-001,Survey-123,8077170715,Coffee
Priya Devi,Mudigere,Hassan,Karnataka,13.1333,75.6333,1.8,Plot-002,Survey-124,9876543211,Coffee
Manjunath,Sakleshpur,Hassan,Karnataka,12.9411,75.7847,3.2,Plot-003,Survey-125,9876543212,Coffee`;

export default function ShipmentsCSVPage() {
  const router = useRouter();
  const { user } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [shipmentName, setShipmentName] = useState('');
  const [productType, setProductType]   = useState('Coffee');
  const [destination, setDestination]   = useState('Germany');
  const [csvFile, setCsvFile]           = useState<File | null>(null);
  const [parsedData, setParsedData]     = useState<ParsedFarmer[]>([]);
  const [valErrors, setValErrors]       = useState<string[]>([]);
  const [processing, setProcessing]     = useState(false);
  const [step, setStep]                 = useState<'upload' | 'preview' | 'success'>('upload');
  const [createdId, setCreatedId]       = useState<string | null>(null);
  const [dragOver, setDragOver]         = useState(false);

  useEffect(() => {
    if (user === null) router.push('/login');
  }, [user, router]);

  if (!user) return null;

  // ── CSV parsing & validation ────────────────────────────────────────────────
  function parseCSV(file: File) {
    setProcessing(true);
    setValErrors([]);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: results => processRows(results.data as Record<string, string>[]),
      error: err => {
        setValErrors([`CSV parsing error: ${err.message}`]);
        setProcessing(false);
      },
    });
  }

  function processRows(rows: Record<string, string>[]) {
    const valid: ParsedFarmer[] = [];
    const errors: string[] = [];

    rows.forEach((row, i) => {
      const rowNum = i + 2;
      if (!row['Farmer Name']?.trim()) { errors.push(`Row ${rowNum}: Missing Farmer Name`); return; }
      const lat  = parseFloat(row['GPS Latitude']);
      const lng  = parseFloat(row['GPS Longitude']);
      const area = parseFloat(row['Land Area (Hectares)']);
      if (isNaN(lat) || lat < -90 || lat > 90)    { errors.push(`Row ${rowNum}: Invalid GPS Latitude (got "${row['GPS Latitude']}")`); return; }
      if (isNaN(lng) || lng < -180 || lng > 180)  { errors.push(`Row ${rowNum}: Invalid GPS Longitude (got "${row['GPS Longitude']}")`); return; }
      if (isNaN(area) || area <= 0)               { errors.push(`Row ${rowNum}: Invalid Land Area — must be > 0`); return; }
      valid.push({
        farmer_name:          row['Farmer Name'].trim(),
        village:              row['Village']?.trim() ?? '',
        district:             row['District']?.trim() ?? '',
        state:                row['State']?.trim() ?? '',
        gps_latitude:         lat,
        gps_longitude:        lng,
        land_area_hectares:   area,
        plot_number:          row['Plot Number']?.trim() ?? '',
        survey_number:        row['Survey Number']?.trim() ?? '',
        phone:                row['Phone']?.trim() ?? '',
        crop_type:            row['Crop Type']?.trim() || 'Coffee',
        gps_verified:         false,
        satellite_status:     'pending',
        deforestation_detected: false,
      });
    });

    if (errors.length > 0) { setValErrors(errors); setProcessing(false); return; }

    setParsedData(valid);
    setStep('preview');
    setProcessing(false);
  }

  function handleFileInput(file: File) {
    if (!file.name.endsWith('.csv')) {
      setValErrors(['Please upload a .csv file']);
      return;
    }
    setCsvFile(file);
    parseCSV(file);
  }

  // ── Create shipment + insert farmers ────────────────────────────────────────
  async function createShipment() {
    if (!user?.id) return;
    const uid = user.id;
    const uemail = user.email;
    if (!shipmentName.trim()) { setValErrors(['Please enter a shipment name']); return; }
    setProcessing(true);
    try {
      // 1. Create shipment row
      const { data: shipData, error: shipErr } = await supabase
        .from('shipments')
        .insert({
          user_id:             uid,
          shipment_name:       shipmentName.trim(),
          product_type:        productType,
          destination_country: destination,
          farmer_count:        parsedData.length,
          total_land_area:     parsedData.reduce((a, f) => a + f.land_area_hectares, 0),
          status:              'draft',
          payment_status:      'unpaid',
          amount_paid:         0,
        })
        .select('id')
        .single();
      if (shipErr) throw shipErr;
      const shipmentId = shipData.id;

      // 2. Bulk insert farmers
      const farmerRows = parsedData.map(f => ({
        shipment_id:          shipmentId,
        user_id:              uid,
        farmer_name:          f.farmer_name,
        village:              f.village,
        district:             f.district,
        state:                f.state,
        gps_latitude:         f.gps_latitude,
        gps_longitude:        f.gps_longitude,
        land_area_hectares:   f.land_area_hectares,
        plot_number:          f.plot_number || null,
        survey_number:        f.survey_number || null,
        phone:                f.phone || null,
        crop_type:            f.crop_type || 'Coffee',
        gps_verified:         false,
        satellite_status:     'pending',
        deforestation_detected: false,
      }));

      const { error: farmErr } = await supabase.from('shipment_farmers').insert(farmerRows);
      if (farmErr) throw farmErr;

      // 3. Audit log
      await supabase.from('audit_log').insert({
        user_id:    uid,
        action:     'SHIPMENT_CREATED_CSV',
        table_name: 'shipments',
        record_id:  shipmentId,
        new_values: { shipment_name: shipmentName, farmer_count: parsedData.length },
      });

      // 4. Trigger email notification (best-effort, don't block on failure)
      try {
        const { data: userData } = await supabase
          .from('users')
          .select('email_settings')
          .eq('id', uid)
          .single();

        // email_settings is already a parsed object (jsonb column), not a string
        const emailSettings = userData?.email_settings as Record<string, boolean> | null;
        if (emailSettings?.shipmentCreated !== false) {
          await fetch('/api/email/shipment-created', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: uemail,
              shipmentName: shipmentName.trim(),
              farmerCount: parsedData.length,
            }),
          });
        }
      } catch { /* email failure is non-fatal */ }

      setCreatedId(shipmentId);
      setStep('success');
    } catch (e: unknown) {
      setValErrors([e instanceof Error ? e.message : 'Failed to create shipment']);
    } finally {
      setProcessing(false);
    }
  }

  function downloadTemplate() {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'naturexpress_farmer_template.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  function reset() {
    setStep('upload'); setCsvFile(null); setParsedData([]);
    setShipmentName(''); setValErrors([]); setCreatedId(null);
  }

  const sat = (s: string) => ({ compliant: { bg: '#f0fdf4', text: '#15803d', label: '✓ Compliant' }, risk: { bg: '#fff7ed', text: '#c2410c', label: '⚠ Risk' }, pending: { bg: '#f1f5f9', text: '#64748b', label: '⏳ Pending' }, failed: { bg: '#fef2f2', text: '#b91c1c', label: '✗ Failed' } }[s] ?? { bg: '#f1f5f9', text: '#64748b', label: s });

  const inp: React.CSSProperties = { width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0', borderRadius: 11, fontSize: 13, color: '#0f172a', background: '#f8fafc', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s' };

  return (
    <div style={{ minHeight: '100vh', background: '#f8faff', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 32px' }}>
        <div style={{ maxWidth: 860, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => router.push('/shipments/list')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '6px 10px', borderRadius: 8 }}>
            <IcoBack /> Shipments
          </button>
          <svg width="5" height="5" viewBox="0 0 5 5" fill="#cbd5e1"><circle cx="2.5" cy="2.5" r="2.5"/></svg>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>Bulk CSV Import</h1>
          <span style={{ fontSize: 12, color: '#64748b', marginLeft: 4 }}>— Create a shipment from a CSV file of farmer data</span>
        </div>
      </div>

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* ══ Step: UPLOAD ════════════════════════════════════════════════════ */}
        {step === 'upload' && (
          <>
            {/* Drop zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFileInput(f); }}
              style={{ border: `2px dashed ${dragOver ? '#1a56db' : '#bfdbfe'}`, borderRadius: 18, background: dragOver ? '#eff6ff' : '#fff', padding: '52px 24px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s' }}>
              <div style={{ color: dragOver ? '#1a56db' : '#94a3b8', marginBottom: 14, display: 'flex', justifyContent: 'center' }}>
                <IcoUp />
              </div>
              {processing ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 28, height: 28, border: '3px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
                  <p style={{ fontSize: 14, color: '#1a56db', fontWeight: 600, margin: 0 }}>Parsing and validating CSV…</p>
                </div>
              ) : csvFile ? (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center', marginBottom: 6 }}>
                    <IcoFile />
                    <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>{csvFile.name}</p>
                  </div>
                  <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>Click to replace file</p>
                </div>
              ) : (
                <div>
                  <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 6px' }}>Drop your CSV file here</p>
                  <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>or click to browse · Max 5MB · .csv only</p>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 22px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', borderRadius: 10, fontSize: 13, fontWeight: 700 }}>
                    Choose CSV File
                  </div>
                </div>
              )}
              <input ref={fileInputRef} type="file" accept=".csv" onChange={e => { const f = e.target.files?.[0]; if (f) handleFileInput(f); }} style={{ display: 'none' }} />
            </div>

            {/* Validation errors */}
            {valErrors.length > 0 && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 14, padding: '16px 20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
                  <div style={{ color: '#ef4444' }}><IcoErr /></div>
                  <p style={{ fontSize: 14, fontWeight: 700, color: '#b91c1c', margin: 0 }}>Validation failed — {valErrors.length} error{valErrors.length !== 1 ? 's' : ''}</p>
                </div>
                <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {valErrors.map((err, i) => <li key={i} style={{ fontSize: 13, color: '#7f1d1d', lineHeight: 1.5 }}>{err}</li>)}
                </ul>
                <p style={{ fontSize: 12, color: '#94a3b8', margin: '12px 0 0' }}>Fix these issues and re-upload the file.</p>
              </div>
            )}

            {/* Template download */}
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '18px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: '0 0 4px' }}>Need a template?</p>
                <p style={{ fontSize: 13, color: '#64748b', margin: 0, lineHeight: 1.5 }}>
                  Download our CSV template with sample data for Karnataka coffee farmers. Required columns: Farmer Name, GPS Latitude, GPS Longitude, Land Area.
                </p>
              </div>
              <button onClick={downloadTemplate}
                style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 18px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', flexShrink: 0 }}>
                <IcoDown /> Download Template
              </button>
            </div>

            {/* Column reference */}
            <div style={{ background: '#f8faff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '16px 20px' }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 10px' }}>Required CSV columns</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>
                {[
                  { col: 'Farmer Name', req: true,  desc: 'Full name of the farmer' },
                  { col: 'GPS Latitude', req: true,  desc: '-90 to 90 (decimal)' },
                  { col: 'GPS Longitude', req: true, desc: '-180 to 180 (decimal)' },
                  { col: 'Land Area (Hectares)', req: true, desc: 'Positive number' },
                  { col: 'Village', req: false, desc: 'Optional' },
                  { col: 'District', req: false, desc: 'Optional' },
                  { col: 'State', req: false, desc: 'Optional' },
                  { col: 'Crop Type', req: false, desc: 'Default: Coffee' },
                  { col: 'Phone', req: false, desc: 'Optional' },
                ].map(c => (
                  <div key={c.col} style={{ padding: '8px 12px', background: '#fff', borderRadius: 9, border: `1px solid ${c.req ? '#bfdbfe' : '#e2e8f0'}` }}>
                    <p style={{ margin: '0 0 2px', fontSize: 12, fontWeight: 700, color: c.req ? '#1a56db' : '#374151' }}>{c.col} {c.req && <span style={{ color: '#ef4444' }}>*</span>}</p>
                    <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>{c.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ══ Step: PREVIEW ═══════════════════════════════════════════════════ */}
        {step === 'preview' && (
          <>
            {/* Success summary */}
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 16, padding: '18px 22px', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}><IcoOk /></div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 15, fontWeight: 700, color: '#15803d', margin: '0 0 4px' }}>{parsedData.length} farmer{parsedData.length !== 1 ? 's' : ''} ready to import</p>
                <p style={{ fontSize: 13, color: '#16a34a', margin: '0 0 10px' }}>
                  Total land: {parsedData.reduce((a, f) => a + f.land_area_hectares, 0).toFixed(2)} ha
                </p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Compliant', count: parsedData.filter(f => f.satellite_status === 'compliant').length, color: '#16a34a' },
                    { label: 'At Risk',   count: parsedData.filter(f => f.satellite_status === 'risk').length,      color: '#c2410c' },
                    { label: 'Pending',   count: parsedData.filter(f => f.satellite_status === 'pending').length,   color: '#64748b' },
                  ].map(m => (
                    <span key={m.label} style={{ fontSize: 12, fontWeight: 600, color: m.color }}>
                      {m.label}: {m.count}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Shipment details */}
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
              <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9' }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>Shipment details</h3>
              </div>
              <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {valErrors.length > 0 && (
                  <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#b91c1c' }}>
                    {valErrors[0]}
                  </div>
                )}
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Shipment Name <span style={{ color: '#ef4444' }}>*</span></label>
                  <input style={inp} value={shipmentName} onChange={e => setShipmentName(e.target.value)} placeholder="e.g. March 2026 — Hamburg Export"
                    onFocus={e => { e.target.style.borderColor = '#1a56db'; e.target.style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; }}
                    onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Product Type</label>
                    <select style={{ ...inp, appearance: 'none' }} value={productType} onChange={e => setProductType(e.target.value)}>
                      {['Coffee','Cocoa','Soy','Palm Oil','Timber','Rubber','Other'].map(p => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Destination (EU)</label>
                    <select style={{ ...inp, appearance: 'none' }} value={destination} onChange={e => setDestination(e.target.value)}>
                      {['Austria','Belgium','Bulgaria','Croatia','Czech Republic','Denmark','Estonia','Finland','France','Germany','Greece','Hungary','Ireland','Italy','Latvia','Lithuania','Luxembourg','Malta','Netherlands','Poland','Portugal','Romania','Slovakia','Slovenia','Spain','Sweden'].map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Farmer table preview */}
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
              <div style={{ padding: '14px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>Preview ({Math.min(10, parsedData.length)} of {parsedData.length})</p>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: '#f8faff' }}>
                      {['Farmer Name','Village','District','GPS','Land (ha)','Satellite'].map(h => (
                        <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '1px solid #e2e8f0' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {parsedData.slice(0, 10).map((f, i) => {
                      const s = sat(f.satellite_status);
                      return (
                        <tr key={i} style={{ borderBottom: i < Math.min(9, parsedData.length - 1) ? '1px solid #f1f5f9' : 'none' }}>
                          <td style={{ padding: '10px 14px', fontWeight: 600, color: '#0f172a' }}>{f.farmer_name}</td>
                          <td style={{ padding: '10px 14px', color: '#64748b' }}>{f.village || '—'}</td>
                          <td style={{ padding: '10px 14px', color: '#64748b' }}>{f.district || '—'}</td>
                          <td style={{ padding: '10px 14px', fontFamily: 'monospace', color: '#475569', fontSize: 11 }}>{f.gps_latitude.toFixed(4)}, {f.gps_longitude.toFixed(4)}</td>
                          <td style={{ padding: '10px 14px', color: '#374151' }}>{f.land_area_hectares}</td>
                          <td style={{ padding: '10px 14px' }}>
                            <span style={{ fontSize: 11, fontWeight: 700, background: s.bg, color: s.text, padding: '3px 9px', borderRadius: 20 }}>{s.label}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {parsedData.length > 10 && (
                <div style={{ padding: '10px 22px', background: '#f8faff', borderTop: '1px solid #f1f5f9', fontSize: 12, color: '#94a3b8', textAlign: 'center' }}>
                  +{parsedData.length - 10} more farmers not shown
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between' }}>
              <button onClick={reset}
                style={{ padding: '11px 22px', border: '1.5px solid #e2e8f0', borderRadius: 11, fontSize: 14, fontWeight: 600, color: '#64748b', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                ← Back to upload
              </button>
              <button onClick={createShipment} disabled={processing || !shipmentName.trim()}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 24px', background: processing || !shipmentName.trim() ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 11, fontSize: 14, fontWeight: 700, cursor: processing || !shipmentName.trim() ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: processing || !shipmentName.trim() ? 'none' : '0 4px 16px rgba(26,86,219,0.4)' }}>
                {processing ? <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /> Creating shipment…</> : <><IcoShip /> Create Shipment with {parsedData.length} Farmers</>}
              </button>
            </div>
          </>
        )}

        {/* ══ Step: SUCCESS ═══════════════════════════════════════════════════ */}
        {step === 'success' && (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 20, padding: '52px 32px', textAlign: 'center' }}>
            <div style={{ width: 72, height: 72, background: '#f0fdf4', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: '#16a34a' }}>
              <IcoOk />
            </div>
            <h2 style={{ fontFamily: "'Outfit',system-ui,sans-serif", fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '0 0 10px', letterSpacing: '-0.02em' }}>Shipment created!</h2>
            <p style={{ fontSize: 14, color: '#64748b', margin: '0 0 6px', lineHeight: 1.6 }}>
              <strong style={{ color: '#0f172a' }}>{parsedData.length} farmers</strong> have been imported successfully.
            </p>
            <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 32px' }}>
              Satellite deforestation checks will run automatically for all farm plots.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              {createdId && (
                <button onClick={() => router.push(`/shipments/${createdId}`)}
                  style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '12px 24px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 16px rgba(26,86,219,0.4)' }}>
                  <IcoShip /> View Shipment →
                </button>
              )}
              <button onClick={() => router.push('/shipments/list')}
                style={{ padding: '12px 20px', border: '1.5px solid #e2e8f0', borderRadius: 12, fontSize: 14, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                All Shipments
              </button>
              <button onClick={reset}
                style={{ padding: '12px 20px', border: '1.5px solid #e2e8f0', borderRadius: 12, fontSize: 14, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                Upload Another
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
}
