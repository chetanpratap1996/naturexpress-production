'use client';

import { useEffect, useState, useCallback, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { parseGeoJSONText, parseKMLText, type EUDRGeometry } from '@/lib/geojsonUtils';
import { normalizeCoordinatePair, parseAreaToHectares } from '@/lib/eudrInputNormalizer';
import { parseIndianLandAreaToHectares } from '@/lib/indiaLandUnits';
import { detectFuzzyDuplicateFarmers } from '@/lib/farmerDedup';
import { loadSavedMapping, saveMappingTemplate } from '@/lib/importMappingMemory';
import { SmartFarmerIntakeCard, type IntakeFarmerRow } from '@/components/SmartFarmerIntakeCard';
import { CelebrateBurst } from '@/components/CelebrateBurst';
import { playErrorThud, playScanComplete } from '@/lib/microFeedback';
import Papa from 'papaparse';
import { autoDetectFarmerColumns as autoDetect, downloadExcelWorkbook, readSpreadsheetAsCsv } from '@/lib/excelHelpers';
import { toast } from 'sonner';
import {
  UploadSimple,
  Check,
  Warning,
  WarningCircle,
  CaretLeft,
  FileText,
  ArrowsClockwise,
  CheckCircle,
  DeviceMobile,
  LinkSimple,
  FileXls,
} from '@phosphor-icons/react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Row { [key: string]: string | undefined; _geometry?: string }
interface MappedRow {
  farmer_name: string; village: string; district: string; state: string;
  gps_latitude: string; gps_longitude: string; land_area_hectares: string;
  crop_type: string; certification: string;
  geometry_geojson?: EUDRGeometry | null;
  _valid: boolean; _errors: string[]; _polygonWarning?: boolean;
}

// DB columns to map to
const DB_COLS = [
  { key: 'farmer_name',       label: 'Farmer Name',       required: true  },
  { key: 'village',           label: 'Village',           required: false },
  { key: 'district',          label: 'District',          required: false },
  { key: 'state',             label: 'State',             required: false },
  { key: 'gps_latitude',      label: 'GPS Latitude',      required: true  },
  { key: 'gps_longitude',     label: 'GPS Longitude',     required: true  },
  { key: 'land_area_hectares',label: 'Land Area (ha)',    required: true  },
  { key: 'crop_type',         label: 'Crop Type',         required: false },
  { key: 'certification',     label: 'Certification',     required: false },
] as const;

// ─── Icons ────────────────────────────────────────────────────────────────────
const Ico = {
  Upload: () => <UploadSimple size={36} weight="duotone" />,
  Check:  () => <Check size={14} weight="bold" />,
  Warn:   () => <Warning size={13} weight="duotone" color="#d97706" />,
  Err:    () => <WarningCircle size={14} weight="duotone" />,
  Back:   () => <CaretLeft size={14} weight="bold" />,
  Spin:   () => <div style={{ width:14, height:14, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'nx-spin .7s linear infinite' }}/>,
  File:   () => <FileText size={22} weight="duotone" />,
  Refresh:() => <ArrowsClockwise size={13} weight="bold" />,
};

// ─── CSV parser (RFC-4180 via PapaParse) ─────────────────────────────────────
function parseCsv(text: string): { headers: string[]; rows: Row[] } {
  const parsed = Papa.parse<Record<string, string>>(text.trim(), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  const headers = (parsed.meta.fields ?? []).filter(Boolean);
  const rows: Row[] = (parsed.data ?? []).map((r) => {
    const row: Row = {};
    headers.forEach((h) => { row[h] = String(r[h] ?? '').trim(); });
    return row;
  });
  return { headers, rows };
}

// ─── Row validator (with silent auto-healing for Indian units, DMS & swapped lat/lng) ──
function validateRow(row: Row, mapping: Record<string, string>): MappedRow {
  const get = (k: string) => (mapping[k] ? (row[mapping[k]] ?? '') : '').trim();
  const errors: string[] = [];
  if (!get('farmer_name')) errors.push('Farmer name required');

  const coords = normalizeCoordinatePair(get('gps_latitude'), get('gps_longitude'));
  if (coords.error) {
    errors.push(coords.error);
  }

  const areaRaw = get('land_area_hectares');
  const areaColHeader = mapping['land_area_hectares'] || '';
  const areaParsed = parseAreaToHectares(areaRaw, areaColHeader);
  const rtcFallback = areaParsed.hectares === null ? parseIndianLandAreaToHectares(areaRaw) : null;
  const resolvedHa = areaParsed.hectares ?? rtcFallback?.hectares ?? null;
  if (!areaRaw) errors.push('Land area required');
  else if (resolvedHa === null || resolvedHa <= 0) errors.push('Area must be > 0');

  const areaVal = resolvedHa !== null ? String(resolvedHa) : areaRaw;
  const latOut = coords.latitude !== null ? String(coords.latitude) : get('gps_latitude');
  const lonOut = coords.longitude !== null ? String(coords.longitude) : get('gps_longitude');

  let geom: EUDRGeometry | null = null;
  if (row._geometry) {
    try { geom = JSON.parse(row._geometry) as EUDRGeometry; } catch { /* ignore */ }
  }
  const polygonWarning = Number(areaVal) > 4 && (!geom || geom.type === 'Point');
  return {
    farmer_name: get('farmer_name'), village: get('village'), district: get('district'),
    state: get('state'), gps_latitude: latOut, gps_longitude: lonOut,
    land_area_hectares: areaVal, crop_type: get('crop_type'),
    certification: get('certification'),
    geometry_geojson: geom,
    _valid: errors.length === 0, _errors: errors, _polygonWarning: polygonWarning,
  };
}

// ─── Steps ────────────────────────────────────────────────────────────────────
const STEPS = ['Upload Excel', 'Map Columns', 'Preview & Validate', 'Import'];

export default function ImportFarmersPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100dvh', background: '#f7f7f4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div style={{ width: 36, height: 36, border: '3px solid #cce0d6', borderTopColor: '#0f4c3a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /></div>}>
      <ImportFarmersContent />
    </Suspense>
  );
}

function ImportFarmersContent() {
  const router = useRouter();
  const { user, loading } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);

  const [planAllows, setPlanAllows] = useState(false);
  const [checkingPlan, setCheckingPlan] = useState(true);

  const [step, setStep]         = useState(0);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders]   = useState<string[]>([]);
  const [rawRows, setRawRows]   = useState<Row[]>([]);
  const [mapping, setMapping]   = useState<Record<string, string>>({});
  const [preview, setPreview]   = useState<MappedRow[]>([]);
  const [progress, setProgress] = useState(0);
  const [importing, setImporting] = useState(false);
  const [result, setResult]     = useState<{ imported: number; skipped: number; errors: string[] } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Shipment to attach farmers to
  const [shipments, setShipments]   = useState<{ id: string; shipment_name: string }[]>([]);
  const [shipmentId, setShipmentId] = useState('');

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const searchParams = useSearchParams();
  const defaultShipment = searchParams.get('shipment');

  // Check plan allows bulk import
  useEffect(() => {
    if (!user?.id) return;
    const uid = user.id;
    (async () => {
      setCheckingPlan(true);
      const { data } = await supabase.from('plan_limits').select('bulk_import').eq('plan', user.plan ?? 'Free').single();
      setPlanAllows(data?.bulk_import === true);
      // Load user's shipments
      const { data: sh } = await supabase.from('shipments').select('id,shipment_name').eq('user_id', uid).is('deleted_at', null).order('created_at', { ascending: false });
      setShipments(sh ?? []);
      if (sh && sh.length > 0) {
        if (defaultShipment && sh.find(s => s.id === defaultShipment)) {
          setShipmentId(defaultShipment);
        } else {
          setShipmentId(sh[0].id);
        }
      }
      setCheckingPlan(false);
    })();
  }, [user?.id, user?.plan, defaultShipment]);

  function processFile(file: File) {
    const name = file.name.toLowerCase();
    if (!name.endsWith('.xlsx') && !name.endsWith('.csv') && !name.endsWith('.geojson') && !name.endsWith('.json') && !name.endsWith('.kml')) {
      toast.error('Please upload a .xlsx, .csv, .geojson, or .kml file.');
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();

    if (name.endsWith('.geojson') || name.endsWith('.json') || name.endsWith('.kml')) {
      reader.onload = e => {
        try {
          const text = String(e.target?.result || '');
          const features = name.endsWith('.kml') ? parseKMLText(text) : parseGeoJSONText(text);
          if (features.length === 0) {
            toast.error('No valid farm polygons or points found in the spatial file.');
            return;
          }
          const h = ['farmer_name', 'gps_latitude', 'gps_longitude', 'land_area_hectares', 'crop_type'];
          const rows: Row[] = features.map(f => ({
            farmer_name: f.name,
            gps_latitude: String(f.lat),
            gps_longitude: String(f.lng),
            land_area_hectares: String(f.areaHa),
            crop_type: 'Coffee',
            _geometry: JSON.stringify(f.geometry),
          }));
          setHeaders(h);
          setRawRows(rows);
          setMapping(loadSavedMapping(h) ?? autoDetect(h));
          setStep(1);
        } catch {
          toast.error('Failed to parse spatial file. Ensure valid GeoJSON or KML format.');
        }
      };
      reader.readAsText(file);
      return;
    }

    if (name.endsWith('.csv')) {
      reader.onload = e => {
        const text = String(e.target?.result || '');
        const { headers: h, rows } = parseCsv(text);
        setHeaders(h);
        setRawRows(rows);
        setMapping(loadSavedMapping(h) ?? autoDetect(h));
        setStep(1);
      };
      reader.readAsText(file);
      return;
    }

    reader.onload = async e => {
      try {
        const data = e.target?.result as ArrayBuffer;
        const text = await readSpreadsheetAsCsv(data);
        const { headers: h, rows } = parseCsv(text);
        setHeaders(h);
        setRawRows(rows);
        setMapping(loadSavedMapping(h) ?? autoDetect(h));
        setStep(1);
      } catch {
        toast.error('Failed to parse the Excel file. Please ensure it is a valid .xlsx format.');
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function downloadTemplate() {
    void downloadExcelWorkbook(
      [
        {
          name: 'Farmers Data',
          rows: [
            { 'Farmer Name': 'John Doe', 'Village': 'Greenville', 'District': 'Springfield', 'State': 'Ohio', 'GPS Latitude': '39.9', 'GPS Longitude': '-83.8', 'Land Area (ha)': '2.5', 'Crop Type': 'Coffee', 'Certification': 'Organic' },
            { 'Farmer Name': 'Jane Smith', 'Village': 'Rivertown', 'District': 'Shelby', 'State': 'Iowa', 'GPS Latitude': '41.6', 'GPS Longitude': '-95.3', 'Land Area (ha)': '4.1', 'Crop Type': 'Cocoa', 'Certification': 'Rainforest Alliance' },
            { 'Farmer Name': 'Carlos Ruiz', 'Village': 'Mountain View', 'District': 'Highlands', 'State': 'Texas', 'GPS Latitude': '31.9', 'GPS Longitude': '-102.3', 'Land Area (ha)': '3.2', 'Crop Type': 'Soy', 'Certification': 'Fairtrade' },
          ],
        },
      ],
      'NatureXpress_Farmers_Template.xlsx'
    );
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault(); setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  function buildPreview() {
    saveMappingTemplate(headers, mapping);
    setPreview(rawRows.map(row => validateRow(row, mapping)));
    setStep(2);
  }

  async function runImport() {
    if (!user?.id) return;
    const uid = user.id;
    if (!shipmentId) { setImportError('Please select a shipment to attach farmers to.'); return; }
    setImporting(true); setImportError(null); setProgress(0);
    const valid = preview.filter(r => r._valid);
    if (valid.length === 0) { setImportError('No valid rows to import.'); setImporting(false); return; }

    try {
      // ── Deduplicate against existing farmers in this shipment & in-file ─────
      const { data: existingFarmers } = await supabase
        .from('shipment_farmers')
        .select('farmer_name,gps_latitude,gps_longitude')
        .eq('user_id', uid)
        .eq('shipment_id', shipmentId)
        .is('deleted_at', null);

      const seenKeys = new Set<string>(
        (existingFarmers ?? []).map((f: { farmer_name: string; gps_latitude: number | null; gps_longitude: number | null }) =>
          `${(f.farmer_name || '').trim().toLowerCase()}|${Number(f.gps_latitude ?? 0).toFixed(4)}|${Number(f.gps_longitude ?? 0).toFixed(4)}`
        )
      );

      const deduped: MappedRow[] = [];
      let duplicateCount = 0;
      for (const r of valid) {
        const key = `${r.farmer_name.trim().toLowerCase()}|${Number(r.gps_latitude || 0).toFixed(4)}|${Number(r.gps_longitude || 0).toFixed(4)}`;
        if (seenKeys.has(key)) {
          duplicateCount++;
          continue;
        }
        seenKeys.add(key);
        deduped.push(r);
      }

      if (deduped.length === 0) {
        setResult({ imported: 0, skipped: preview.length - valid.length + duplicateCount, errors: [] });
        setStep(3);
        setImporting(false);
        return;
      }

      // ── Limit Check ─────────────────────────────────────────────────────────
      const [{ count: currentFarmers }, { data: limits }] = await Promise.all([
        supabase.from('shipment_farmers').select('id', { count: 'exact', head: true }).eq('user_id', uid).is('deleted_at', null),
        supabase.from('plan_limits').select('max_farmers_total').eq('plan', user.plan ?? 'Free').single()
      ]);

      const maxFarmers = limits?.max_farmers_total ?? 50;
      const current = currentFarmers ?? 0;

      if (current + deduped.length > maxFarmers) {
        const remaining = Math.max(0, maxFarmers - current);
        throw new Error(`Plan limit reached! Your plan allows up to ${maxFarmers.toLocaleString()} farmers total. You currently have ${current} farmers, so you can only import ${remaining} more. Please upgrade your plan for higher limits.`);
      }

      const BATCH = 50;
      let imported = 0;
      const insertedIds: string[] = [];

      for (let i = 0; i < deduped.length; i += BATCH) {
        const chunk = deduped.slice(i, i + BATCH).map(r => ({
          user_id:            uid,
          shipment_id:        shipmentId,
          farmer_name:        r.farmer_name,
          village:            r.village || null,
          district:           r.district || null,
          state:              r.state || null,
          gps_latitude:       r.gps_latitude ? Number(r.gps_latitude) : null,
          gps_longitude:      r.gps_longitude ? Number(r.gps_longitude) : null,
          land_area_hectares: r.land_area_hectares ? Number(r.land_area_hectares) : null,
          crop_type:          r.crop_type || null,
          certification:      r.certification || null,
          satellite_status:   'pending',
          deforestation_detected: false,
          gps_verified:       !!(r.gps_latitude && r.gps_longitude),
          ...(r.geometry_geojson ? { geometry_geojson: r.geometry_geojson, geometry_type: r.geometry_geojson.type } : {}),
        }));
        let { data: inserted, error: e } = await supabase
          .from('shipment_farmers')
          .insert(chunk)
          .select('id');
        if (e && e.message?.includes('geometry_geojson')) {
          const fallbackChunk = chunk.map(({ geometry_geojson: _g, geometry_type: _t, ...rest }) => rest);
          const retry = await supabase.from('shipment_farmers').insert(fallbackChunk).select('id');
          inserted = retry.data;
          e = retry.error;
        }
        if (e) throw new Error(e.message);
        (inserted ?? []).forEach((row: { id: string }) => insertedIds.push(row.id));
        imported += chunk.length;
        setProgress(Math.round((imported / deduped.length) * 100));
      }

      // Update the shipment's farmer count and total land area
      const { data: sf } = await supabase.from('shipment_farmers').select('id,land_area_hectares').eq('shipment_id', shipmentId).is('deleted_at', null);
      if (sf) {
         const newCount = sf.length;
         const totalArea = sf.reduce((sum, f) => sum + (Number(f.land_area_hectares) || 0), 0);
         await supabase.from('shipments').update({ farmer_count: newCount, total_land_area: totalArea }).eq('id', shipmentId);
      }

      await supabase.from('audit_log').insert({
        user_id: uid,
        action: 'farmers_bulk_imported',
        table_name: 'shipment_farmers',
        record_id: shipmentId,
        new_values: { count: imported, skipped_duplicates: duplicateCount, shipment_id: shipmentId, file: fileName },
      });

      // ── Trigger satellite verification in the background ──────────────────
      // Fire-and-forget: don't block the success screen. The cron will also
      // catch any farmers that fail here within 15 minutes.
      if (insertedIds.length > 0) {
        const { data: { session } } = await supabase.auth.getSession();
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        };
        fetch('/api/satellite/verify', {
          method: 'POST',
          headers,
          body: JSON.stringify({ farmerIds: insertedIds, userId: uid }),
        }).catch((err) => console.warn('[import] Background verification request failed:', err));
      }

      setResult({ imported, skipped: (preview.length - valid.length) + duplicateCount, errors: [] });
      playScanComplete();
      setStep(3);
    } catch (e: unknown) {
      playErrorThud();
      setImportError(e instanceof Error ? e.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  }

  function reset() {
    setStep(0); setFileName(''); setHeaders([]); setRawRows([]);
    setMapping({}); setPreview([]); setProgress(0); setResult(null); setImportError(null);
  }

  const handleSmartIntakeRows = useCallback((intakeRows: IntakeFarmerRow[], sourceLabel: string) => {
    const dbKeys = DB_COLS.map((c) => c.key);
    const identityMap: Record<string, string> = {};
    for (const k of dbKeys) identityMap[k] = k;
    const raw: Row[] = intakeRows.map((r) => ({ ...r }));
    setFileName(sourceLabel);
    setHeaders(dbKeys);
    setRawRows(raw);
    setMapping(identityMap);
    setPreview(raw.map((r) => validateRow(r, identityMap)));
    setStep(2);
  }, []);

  if (!user) return null;

  const validCount   = preview.filter(r => r._valid).length;
  const invalidCount = preview.length - validCount;

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Header ───────────────────────────────────────────────── */}
      <div id="nx-imp-hdr-wrap" style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 32px' }}>
        <div id="nx-imp-header" style={{ maxWidth: 960, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', gap: 14 }}>
          <button onClick={() => router.push('/shipments/list')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
            <Ico.Back /> Back
          </button>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0, lineHeight: 1.2 }}>Import Farm Plots</h1>
            <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Excel, CSV, KML, or GeoJSON · Acres are automatically converted to hectares</p>
          </div>
        </div>
      </div>

      <div id="nx-imp-pad" style={{ maxWidth: 960, margin: '0 auto', padding: '28px 32px' }}>

        {/* ── Stepper ──────────────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 28, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '14px 24px', overflowX: 'auto' }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', flex: i < STEPS.length - 1 ? 1 : undefined, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: i < step ? '#22c55e' : i === step ? '#0f4c3a' : '#f1f5f9', color: i <= step ? '#fff' : '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, transition: 'all 0.2s', flexShrink: 0 }}>
                  {i < step ? <Ico.Check /> : i + 1}
                </div>
                <span style={{ fontSize: 13, fontWeight: i === step ? 700 : 500, color: i === step ? '#0f172a' : i < step ? '#22c55e' : '#94a3b8', whiteSpace: 'nowrap' }}>{s}</span>
              </div>
              {i < STEPS.length - 1 && <div style={{ flex: 1, height: 2, background: i < step ? '#22c55e' : '#f1f5f9', margin: '0 12px', borderRadius: 2, minWidth: 20, transition: 'background 0.3s' }} />}
            </div>
          ))}
        </div>

        {/* ── Plan gate wraps all steps ─────────────────────────── */}
        {checkingPlan ? (
          <div style={{ textAlign: 'center', padding: 60 }}>
            <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#0f4c3a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', margin: '0 auto 12px' }} />
            <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Checking plan access…</p>
          </div>
        ) : (
          <>

            {/* ── Step 0: Upload ───────────────────────────────────── */}
            {step === 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* Unified 3-option non-technical entry strip */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
                  <div style={{ padding: '12px 14px', borderRadius: 12, background: '#eaf2ee', border: '1.5px solid #0f4c3a', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 9, background: '#0f4c3a', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <FileXls size={18} weight="duotone" />
                    </div>
                    <div>
                      <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: '#0f4c3a' }}>Upload File</p>
                      <p style={{ margin: '1px 0 0', fontSize: 11, color: '#2b5e4c' }}>Excel, CSV, KML, or GeoJSON</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => router.push('/field-capture')}
                    style={{ padding: '12px 14px', borderRadius: 12, background: '#fff', border: '1px solid #e5e4de', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                  >
                    <div style={{ width: 34, height: 34, borderRadius: 9, background: '#f4f3ee', color: '#0f4c3a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <DeviceMobile size={18} weight="duotone" />
                    </div>
                    <div>
                      <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: '#141815' }}>Field Capture</p>
                      <p style={{ margin: '1px 0 0', fontSize: 11, color: '#5c635e' }}>Walk plot &amp; capture GPS on phone</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push('/suppliers')}
                    style={{ padding: '12px 14px', borderRadius: 12, background: '#fff', border: '1px solid #e5e4de', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                  >
                    <div style={{ width: 34, height: 34, borderRadius: 9, background: '#f4f3ee', color: '#0f4c3a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <LinkSimple size={18} weight="duotone" />
                    </div>
                    <div>
                      <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: '#141815' }}>Supplier Collection</p>
                      <p style={{ margin: '1px 0 0', fontSize: 11, color: '#5c635e' }}>Collect plots via supplier network</p>
                    </div>
                  </button>
                </div>

                {/* Instant Smart Intake (WhatsApp / Maps Pin / RTC Photo OCR) */}
                <SmartFarmerIntakeCard onImportRows={handleSmartIntakeRows} />

                {/* Drop zone */}
                <div
                  onDragOver={e => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                  onClick={() => fileRef.current?.click()}
                  style={{ border: `2.5px dashed ${dragging ? '#0f4c3a' : '#cbd5e1'}`, borderRadius: 16, padding: '52px 32px', textAlign: 'center', cursor: 'pointer', background: dragging ? '#eaf2ee' : '#fff', transition: 'all 0.2s', animation: dragging ? 'nx-pulse 1s ease infinite' : 'none' }}>
                  <div style={{ color: dragging ? '#0f4c3a' : '#94a3b8', marginBottom: 14, display: 'flex', justifyContent: 'center' }}><Ico.Upload /></div>
                  <p style={{ fontSize: 16, fontWeight: 700, color: dragging ? '#0f4c3a' : '#374151', margin: '0 0 6px' }}>{dragging ? 'Drop it here!' : 'Drag & drop your Excel, CSV, GeoJSON, or KML file'}</p>
                  <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 18px' }}>Supports .xlsx, .csv, .geojson (RFC 7946), and .kml (Google Earth / India Coffee App)</p>
                  <span style={{ display: 'inline-block', padding: '8px 20px', background: '#0f4c3a', color: '#fff', borderRadius: 9, fontSize: 13, fontWeight: 700, boxShadow: '0 2px 10px rgba(15,76,58,0.25)' }}>Choose file</span>
                  <input ref={fileRef} type="file" accept=".xlsx,.csv,.geojson,.json,.kml" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) processFile(f); }} />
                </div>

                {/* Format guide */}
                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '20px 24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: 0 }}>Expected Excel columns</p>
                    <button onClick={downloadTemplate} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 12, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#cce0d6'; (e.currentTarget as HTMLButtonElement).style.background = '#f7f7f4'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#e2e8f0'; (e.currentTarget as HTMLButtonElement).style.background = '#fff'; }}>
                      <Ico.File /> Download Template
                    </button>
                  </div>
                  <div id="nx-imp-cols" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
                    {DB_COLS.map(c => (
                      <div key={c.key} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.required ? '#0f4c3a' : '#94a3b8', flexShrink: 0 }} />
                        <span style={{ fontSize: 12, color: '#374151', fontWeight: c.required ? 700 : 400 }}>{c.label}{c.required ? ' *' : ''}</span>
                      </div>
                    ))}
                  </div>
                  <p style={{ margin: '12px 0 0', fontSize: 11, color: '#94a3b8' }}>* Required · Column names are auto-detected (case-insensitive)</p>
                </div>
              </div>
            )}

            {/* ── Step 1: Column mapping ──────────────────────────── */}
            {step === 1 && (
              <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '24px 28px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: '#eaf2ee', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0f4c3a' }}><Ico.File /></div>
                  <div>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>{fileName}</p>
                    <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>{rawRows.length} rows detected · Map Excel columns to database fields</p>
                  </div>
                </div>
                <div id="nx-imp-map" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  {DB_COLS.map(col => (
                    <div key={col.key}>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                        {col.label}{col.required ? <span style={{ color: '#dc2626' }}> *</span> : ''}
                      </label>
                      <select value={mapping[col.key] ?? ''} onChange={e => setMapping(prev => ({ ...prev, [col.key]: e.target.value }))}
                        style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, color: '#0f172a', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }}>
                        <option value="">— skip —</option>
                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
                  <button onClick={() => setStep(0)} style={{ padding: '10px 20px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}>Back</button>
                  <button onClick={buildPreview} style={{ padding: '10px 24px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 10px rgba(15,76,58,0.25)' }}>Preview Data →</button>
                </div>
              </div>
            )}

            {/* ── Step 2: Preview & validate ──────────────────────── */}
            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Summary bar */}
                <div id="nx-imp-summary" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
                  <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 18px' }}>
                    <p style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: 0 }}>{preview.length}</p>
                    <p style={{ fontSize: 12, color: '#64748b', margin: '3px 0 0' }}>Total rows</p>
                  </div>
                  <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '14px 18px' }}>
                    <p style={{ fontSize: 22, fontWeight: 800, color: '#15803d', margin: 0 }}>{validCount}</p>
                    <p style={{ fontSize: 12, color: '#16a34a', margin: '3px 0 0' }}>Valid — ready to import</p>
                  </div>
                  <div style={{ background: invalidCount > 0 ? '#fef2f2' : '#f7f7f4', border: `1px solid ${invalidCount > 0 ? '#fecaca' : '#e2e8f0'}`, borderRadius: 12, padding: '14px 18px' }}>
                    <p style={{ fontSize: 22, fontWeight: 800, color: invalidCount > 0 ? '#dc2626' : '#94a3b8', margin: 0 }}>{invalidCount}</p>
                    <p style={{ fontSize: 12, color: invalidCount > 0 ? '#dc2626' : '#94a3b8', margin: '3px 0 0' }}>Rows with errors (skipped)</p>
                  </div>
                </div>

                {/* Shipment selector */}
                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '16px 20px' }}>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>Attach farmers to shipment</label>
                  {shipments.length === 0 ? (
                    <p style={{ fontSize: 13, color: '#dc2626', margin: 0 }}>No shipments found. <span style={{ cursor: 'pointer', color: '#0f4c3a', fontWeight: 600 }} onClick={() => router.push('/shipments/new')}>Create one first →</span></p>
                  ) : (
                    <select value={shipmentId} onChange={e => setShipmentId(e.target.value)}
                      style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, color: '#0f172a', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }}>
                      {shipments.map(s => <option key={s.id} value={s.id}>{s.shipment_name}</option>)}
                    </select>
                  )}
                </div>

                {/* Fuzzy duplicate farmer warning (fuse.js + GPS proximity) */}
                {(() => {
                  const fuzzyDups = detectFuzzyDuplicateFarmers(
                    preview
                      .filter(r => r._valid)
                      .map(r => ({
                        farmer_name: r.farmer_name,
                        village: r.village,
                        gps_latitude: Number(r.gps_latitude),
                        gps_longitude: Number(r.gps_longitude),
                      }))
                  );
                  if (fuzzyDups.length === 0) return null;
                  return (
                    <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '12px 16px' }}>
                      <p style={{ margin: '0 0 4px', fontSize: 12.5, fontWeight: 700, color: '#92400e' }}>
                        ⚠ Possible Duplicate Plots Detected ({fuzzyDups.length})
                      </p>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11.5, color: '#78350f', lineHeight: 1.5 }}>
                        {fuzzyDups.slice(0, 5).map((d, i) => (
                          <li key={i}>
                            <strong>{d.primaryName}</strong> ≈ <strong>{d.duplicateName}</strong> — {d.reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })()}

                {/* Preview table */}
                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, overflow: 'hidden' }}>
                  <div style={{ overflowX: 'auto', maxHeight: 400, overflowY: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                      <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                        <tr style={{ background: '#f7f7f4', borderBottom: '1px solid #e2e8f0' }}>
                          <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Status</th>
                          {DB_COLS.map(c => <th key={c.key} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>{c.label}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {preview.map((row, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9', background: row._valid ? '' : '#fff5f5', transition: 'background 0.1s' }}>
                            <td style={{ padding: '8px 12px' }}>
                              {row._valid
                                ? <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#15803d', fontSize: 11, fontWeight: 700 }}><Ico.Check />OK</span>
                                    {row._polygonWarning && (
                                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#b45309', fontSize: 10, fontWeight: 600 }}><Ico.Warn />&gt;4 ha needs polygon</span>
                                    )}
                                  </div>
                                : <div>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#dc2626', fontSize: 11, fontWeight: 700 }}><Ico.Err />Error</span>
                                    {row._errors.map((e, i) => <p key={i} style={{ margin: '2px 0 0', fontSize: 10, color: '#dc2626' }}>{e}</p>)}
                                  </div>
                              }
                            </td>
                            {DB_COLS.map(c => <td key={c.key} style={{ padding: '8px 12px', color: row[c.key as keyof MappedRow] && row[c.key as keyof MappedRow] !== '' ? '#374151' : '#d1d5db' }}>{(row[c.key as keyof MappedRow] as string) || '—'}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {rawRows.length > 200 && (
                    <div style={{ padding: '10px 16px', borderTop: '1px solid #f1f5f9', background: '#fffbeb', fontSize: 12, color: '#92400e', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Ico.Warn /> Showing first 200 of {rawRows.length} rows. All {rawRows.length} valid rows will be imported.
                    </div>
                  )}
                </div>

                {importError && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', fontSize: 13, color: '#b91c1c' }}>
                    <Ico.Err />{importError}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button onClick={() => setStep(1)} disabled={importing} style={{ padding: '10px 20px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}>Back</button>
                  <button onClick={runImport} disabled={importing || validCount === 0 || !shipmentId}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 24px', background: (importing || validCount === 0) ? '#94a3b8' : '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: (importing || validCount === 0) ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(26,86,219,0.35)' }}>
                    {importing ? <><Ico.Spin /> Importing… {progress}%</> : `Import ${validCount} Farmers →`}
                  </button>
                </div>

                {/* Progress bar (shown during import) */}
                {importing && (
                  <div>
                    <div style={{ height: 6, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${progress}%`, background: '#0f4c3a', borderRadius: 99, transition: 'width 0.4s ease' }} />
                    </div>
                    <p style={{ fontSize: 11, color: '#64748b', margin: '6px 0 0', textAlign: 'center' }}>{progress}% complete</p>
                  </div>
                )}
              </div>
            )}

            {/* ── Step 3: Done ─────────────────────────────────────── */}
            {step === 3 && result && (
              <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '40px 32px', textAlign: 'center' }}>
                <CelebrateBurst active={result.imported > 0} />
                <div className="nx-check-pop" style={{ width: 60, height: 60, borderRadius: '50%', background: '#f0fdf4', border: '2px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', color: '#16a34a' }}>
                  <CheckCircle size={32} weight="duotone" />
                </div>
                <h2 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 800, color: '#0f172a' }}>Import Complete!</h2>
                <p style={{ margin: '0 0 16px', fontSize: 14, color: '#64748b' }}>{result.imported} farmers imported successfully{result.skipped > 0 ? `, ${result.skipped} rows skipped` : ''}.</p>
                <div style={{ maxWidth: 520, margin: '0 auto 24px', padding: '11px 14px', borderRadius: 10, background: '#f4f9f6', border: '1px solid #cce0d6', fontSize: 12, color: '#0f4c3a', lineHeight: 1.45 }}>
                  <strong>Running automatically in background:</strong> GPS ring auto-healing, Sentinel-2 satellite verification, compliance scoring, and DDS draft preparation. No extra clicks needed.
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button onClick={reset} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 20px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}>
                    <Ico.Refresh /> Import Another File
                  </button>
                  <button onClick={() => router.push('/autonomous')} style={{ padding: '10px 20px', background: '#eaf2ee', color: '#0f4c3a', border: '1px solid #cce0d6', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                    View Autopilot →
                  </button>
                  <button onClick={() => router.push('/farmers')} style={{ padding: '10px 24px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(26,86,219,0.35)' }}>
                    View Farmers →
                  </button>
                </div>
              </div>
            )}

          </>
        )}
      </div>

      <style>{`
        @media (max-width: 767px) {
          #nx-imp-hdr-wrap { padding: 0 14px !important; }
          #nx-imp-header { height: auto !important; min-height: 56px !important; padding: 10px 0 !important; flex-wrap: wrap !important; gap: 10px !important; }
          #nx-imp-pad { padding: 14px 12px !important; }
          #nx-imp-map { grid-template-columns: 1fr !important; }
          #nx-imp-cols { grid-template-columns: 1fr 1fr !important; }
        }
        @media (max-width: 479px) {
          #nx-imp-cols { grid-template-columns: 1fr !important; }
          #nx-imp-summary { grid-template-columns: 1fr !important; gap: 8px !important; }
          #nx-imp-header h1 { font-size: 14px !important; }
        }
      `}</style>
    </div>
  );
}
