'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { EUDR_ANNEX_I_HS_CODES } from '@/lib/eudrCatalog';
import { parseGeoJSONText, parseKMLText, type EUDRGeometry } from '@/lib/geojsonUtils';
import { type PortSimulationReport } from '@/lib/eudrVerificationEngine';
import { supabase } from '@/lib/supabase';
import {
  ShieldCheck,
  Warning,
  UploadSimple,
  CheckCircle,
  XCircle,
  CircleNotch,
  ArrowRight,
  Copy,
  Trash,
  Sparkle,
  MapPin,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import Papa from 'papaparse';
import { readSpreadsheetRows } from '@/lib/excelHelpers';
import InboundDdsValidatorCard from '@/components/InboundDdsValidatorCard';

const FarmerMap = dynamic(() => import('@/components/FarmerMap'), { ssr: false });

const SAMPLE_GEOJSON = JSON.stringify({
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'Kodagu Estate Plot 1', area_ha: 2.4 },
      geometry: { type: 'Point', coordinates: [75.7382, 12.4244] },
    },
    {
      type: 'Feature',
      properties: { name: 'Chikmagalur Ridge Plot 2', area_ha: 3.1 },
      geometry: { type: 'Point', coordinates: [75.7720, 13.3161] },
    },
  ],
}, null, 2);

interface VerifiedPlot {
  id: string;
  farmer_name: string;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  geometry_geojson: EUDRGeometry | null;
  satellite_status: string;
  deforestation_detected: boolean;
  ndvi_2020?: number | null;
  ndvi_current?: number | null;
}

const MAX_BATCH_PLOTS = 50;

export default function PrePurchaseScreenerPage() {
  const router = useRouter();
  const [hsCode, setHsCode] = useState('0901.11');
  const [netMassKg, setNetMassKg] = useState('2000');
  const [rawInput, setRawInput] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [report, setReport] = useState<PortSimulationReport | null>(null);
  const [duplicates, setDuplicates] = useState<string[]>([]);
  const [plotCount, setPlotCount] = useState(0);
  const [checkedPlots, setCheckedPlots] = useState<VerifiedPlot[]>([]);
  const [sentinelAvailable, setSentinelAvailable] = useState<boolean | null>(null);
  const [falsePositivesMitigated, setFalsePositivesMitigated] = useState(0);
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [plotFilter, setPlotFilter] = useState<'all' | 'flagged'>('all');

  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedPreview = useMemo(() => {
    const trimmed = rawInput.trim();
    if (!trimmed) return { count: 0, totalHa: 0, parseError: null as string | null };
    try {
      const features = trimmed.startsWith('<') ? parseKMLText(trimmed) : parseGeoJSONText(trimmed);
      const totalHa = Math.round(features.reduce((sum, f) => sum + (Number(f.areaHa) || 0), 0) * 10) / 10;
      return { count: features.length, totalHa, parseError: features.length === 0 ? 'No valid geometry or coordinates found.' : null };
    } catch {
      return { count: 0, totalHa: 0, parseError: 'Invalid GeoJSON or KML syntax.' };
    }
  }, [rawInput]);

  function processFile(file: File) {
    const lower = file.name.toLowerCase();
    setFileName(file.name);
    const reader = new FileReader();
    if (lower.endsWith('.xlsx') || lower.endsWith('.csv')) {
      reader.onload = async () => {
        try {
          let rows: Record<string, unknown>[] = [];
          if (lower.endsWith('.csv')) {
            const parsed = Papa.parse<Record<string, unknown>>(String(reader.result || ''), {
              header: true,
              skipEmptyLines: true,
            });
            rows = parsed.data;
          } else {
            rows = await readSpreadsheetRows(reader.result as ArrayBuffer);
          }
          const features = rows
            .map((r, i) => {
              const norm = Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toLowerCase().trim(), v]));
              const lat = Number(norm.gps_latitude ?? norm.latitude ?? norm.lat ?? norm['gps lat']);
              const lng = Number(norm.gps_longitude ?? norm.longitude ?? norm.lon ?? norm.lng ?? norm['gps lon']);
              const area = Number(norm.land_area_hectares ?? norm['land area (ha)'] ?? norm.area ?? norm.hectares ?? norm.ha ?? 1) || 1;
              const name = String(norm.farmer_name ?? norm['farmer name'] ?? norm.name ?? norm.farmer ?? `Plot ${i + 1}`);
              if (isNaN(lat) || isNaN(lng) || lat === 0 || lng === 0) return null;
              return {
                type: 'Feature',
                properties: { name, area_ha: area },
                geometry: { type: 'Point', coordinates: [lng, lat] },
              };
            })
            .filter(Boolean);
          if (features.length === 0) {
            setError('No valid latitude/longitude rows found in the spreadsheet.');
            return;
          }
          setRawInput(JSON.stringify({ type: 'FeatureCollection', features }, null, 2));
          setError(null);
          toast.success(`Loaded ${features.length} plots from ${file.name}`);
        } catch {
          setError('Failed to parse spreadsheet. Ensure valid .xlsx or .csv format.');
        }
      };
      if (lower.endsWith('.csv')) reader.readAsText(file);
      else reader.readAsArrayBuffer(file);
      return;
    }

    reader.onload = () => {
      setRawInput(String(reader.result || ''));
      setError(null);
      toast.success(`Loaded ${file.name}`);
    };
    reader.readAsText(file);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }

  function resetAll() {
    setRawInput('');
    setFileName(null);
    setReport(null);
    setDuplicates([]);
    setCheckedPlots([]);
    setPlotCount(0);
    setSelectedPlotId(null);
    setError(null);
  }

  async function runScreener() {
    setError(null);
    setReport(null);
    setDuplicates([]);
    setSelectedPlotId(null);

    const parsedWeight = parseFloat(netMassKg);
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      setError('Offered Lot Weight must be greater than 0 kg.');
      return;
    }

    try {
      const trimmed = rawInput.trim();
      if (!trimmed) {
        setError('Paste or upload an aggregator GeoJSON, KML, CSV, or Excel file first.');
        return;
      }
      const features = trimmed.startsWith('<') ? parseKMLText(trimmed) : parseGeoJSONText(trimmed);
      if (features.length === 0) {
        setError('No valid plots found in the uploaded GeoJSON/KML.');
        return;
      }
      if (features.length > MAX_BATCH_PLOTS) {
        setError(`Batch contains ${features.length} plots. Pre-purchase screener supports up to ${MAX_BATCH_PLOTS} plots per check.`);
        return;
      }

      const plots = features.map((f, idx) => ({
        id: `pre-${idx}`,
        farmer_name: f.name,
        gps_latitude: f.lat,
        gps_longitude: f.lng,
        land_area_hectares: f.areaHa,
        geometry_geojson: f.geometry as EUDRGeometry,
      }));

      setChecking(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setError('Please sign in to run live Sentinel-2 pre-purchase screening.');
        return;
      }

      const res = await fetch('/api/eudr/pre-purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          hsCode,
          netMassKg: parsedWeight,
          plots,
          legalityDocsCount: 0,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Pre-purchase screening failed');
      }

      setPlotCount(plots.length);
      setDuplicates(json.duplicates ?? []);
      setReport(json.report);
      setCheckedPlots(json.verifiedPlots ?? plots);
      setSentinelAvailable(Boolean(json.sentinelAvailable));
      setFalsePositivesMitigated(Number(json.falsePositivesMitigatedCount ?? 0));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to screen spatial file');
    } finally {
      setChecking(false);
    }
  }

  function createShipmentFromPlots() {
    if (typeof window !== 'undefined' && checkedPlots.length > 0) {
      sessionStorage.setItem('nx_prepurchase_plots', JSON.stringify({ hsCode, netMassKg, plots: checkedPlots }));
    }
    router.push('/shipments/new');
  }

  function copyVerdictSummary() {
    if (!report) return;
    const verdict = report.readyForPort && duplicates.length === 0 ? 'SAFE TO PROCEED' : 'HOLD ADVANCE — FIX GAPS FIRST';
    const flagged = checkedPlots.filter(p => p.deforestation_detected || p.satellite_status === 'risk' || p.satellite_status === 'failed');
    const summary = [
      `NatureXpress EUDR Pre-Purchase Verdict: ${verdict}`,
      `Commodity HS: ${hsCode} | Offered Lot: ${netMassKg} kg`,
      `Score: ${report.score}% | Plots Screened: ${plotCount} | Verified Capacity: ${report.massBalance.verifiedCapacityKg.toLocaleString()} kg`,
      duplicates.length > 0 ? `Duplicate/Overlapping Coordinates: ${duplicates.length}` : null,
      flagged.length > 0 ? `Flagged Plots: ${flagged.map(f => f.farmer_name).join(', ')}` : 'Flagged Plots: None',
    ].filter(Boolean).join('\n');
    navigator.clipboard.writeText(summary);
    toast.success('Verdict summary copied to clipboard');
  }

  const visiblePlots = useMemo(() => {
    if (plotFilter === 'flagged') {
      return checkedPlots.filter(p => p.deforestation_detected || p.satellite_status === 'risk' || p.satellite_status === 'failed');
    }
    return checkedPlots;
  }, [checkedPlots, plotFilter]);

  const totalScreenedHa = useMemo(
    () => Math.round(checkedPlots.reduce((s, p) => s + (Number(p.land_area_hectares) || 0), 0) * 10) / 10,
    [checkedPlots]
  );

  return (
    <div className="min-h-screen bg-[#f7f7f4] pb-20 font-sans">
      <header className="bg-white border-b border-[#e5e4de] py-3.5 px-4 sm:px-6 z-20 md:sticky md:top-0">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="bg-[#0f4c3a] p-2 rounded-xl text-white">
              <ShieldCheck size={22} weight="duotone" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">Pre-Purchase Check</h1>
              <p className="text-xs text-slate-500">
                Screen GeoJSON, KML, CSV, or Excel plots against Sentinel-2 before paying an advance
              </p>
            </div>
          </div>
          {(rawInput || report) && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e5e4de] bg-[#fafaf8] text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              <Trash size={13} weight="duotone" /> Reset
            </button>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-7 space-y-6">
        <InboundDdsValidatorCard />
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`bg-white border rounded-2xl p-6 shadow-sm space-y-4 transition-colors ${dragOver ? 'border-[#0f4c3a] bg-[#f4f7f5]' : 'border-[#e5e4de]'}`}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Commodity HS Code</label>
              <select
                value={hsCode}
                onChange={(e) => setHsCode(e.target.value)}
                className="w-full px-3 py-2.5 border border-[#e5e4de] rounded-xl text-sm bg-white focus:outline-none focus:border-[#0f4c3a]"
              >
                {EUDR_ANNEX_I_HS_CODES.map((h) => (
                  <option key={h.code} value={h.code}>{h.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Offered Lot Weight (kg)</label>
              <input
                type="number"
                min={1}
                value={netMassKg}
                onChange={(e) => setNetMassKg(e.target.value)}
                className="w-full px-3 py-2.5 border border-[#e5e4de] rounded-xl text-sm tabular-nums focus:outline-none focus:border-[#0f4c3a]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Aggregator GeoJSON, KML, Excel or CSV</label>
                {fileName && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#eaf2ee] text-[#0f4c3a]">
                    {fileName}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => { setRawInput(SAMPLE_GEOJSON); setFileName('sample-kodagu-lot.geojson'); setError(null); }}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
                >
                  Load Sample GeoJSON
                </button>
                <label className="text-xs font-bold text-[#0f4c3a] hover:underline cursor-pointer flex items-center gap-1">
                  <UploadSimple size={15} weight="duotone" /> Upload File
                  <input type="file" accept=".geojson,.json,.kml,.xlsx,.csv" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>
            <textarea
              rows={6}
              placeholder="Paste GeoJSON FeatureCollection or KML from middleman / curing works — or drag & drop a .geojson, .kml, .csv, or .xlsx file here..."
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              className="w-full px-3 py-2.5 border border-[#e5e4de] rounded-xl text-xs font-mono bg-[#fafaf8] focus:outline-none focus:border-[#0f4c3a]"
            />

            {/* Live client-side parse indicator */}
            {rawInput.trim() && (
              <div className="mt-2 flex items-center justify-between flex-wrap gap-2 text-xs">
                {parsedPreview.parseError ? (
                  <span className="text-amber-700 font-semibold">{parsedPreview.parseError}</span>
                ) : (
                  <span className={`font-semibold tabular-nums ${parsedPreview.count > MAX_BATCH_PLOTS ? 'text-red-600' : 'text-[#0f4c3a]'}`}>
                    Parsed {parsedPreview.count} / {MAX_BATCH_PLOTS} plots · {parsedPreview.totalHa} ha total
                    {parsedPreview.count > MAX_BATCH_PLOTS && ' (exceeds batch limit of 50)'}
                  </span>
                )}
                <span className="text-slate-400">Max 50 plots per pre-purchase batch</span>
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between flex-wrap gap-3 pt-1">
            <button
              onClick={runScreener}
              disabled={checking || parsedPreview.count > MAX_BATCH_PLOTS}
              className="px-6 py-2.5 bg-[#0f4c3a] text-white rounded-xl text-sm font-bold hover:bg-[#0b3b2d] disabled:opacity-60 inline-flex items-center gap-2 transition-colors"
            >
              {checking && <CircleNotch size={15} weight="bold" className="animate-spin" />}
              {checking ? 'Running Live Sentinel-2 Check…' : 'Run Pre-Purchase EUDR Check →'}
            </button>
            <span className="text-[11px] text-slate-400">Checks 2020 baseline forest cover, duplicates, and mass-balance yield</span>
          </div>
        </div>

        {report && (
          <div className={`bg-white border-2 rounded-2xl p-6 shadow-sm space-y-5 ${report.readyForPort && duplicates.length === 0 ? 'border-emerald-300' : 'border-amber-300'}`}>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    {report.readyForPort && duplicates.length === 0 ? (
                      <><CheckCircle size={20} weight="duotone" className="text-emerald-600" /> SAFE TO PROCEED ({plotCount} plots screened)</>
                    ) : (
                      <><Warning size={20} weight="duotone" className="text-amber-600" /> HOLD ADVANCE — FIX GAPS FIRST ({plotCount} plots)</>
                    )}
                  </h2>
                  {sentinelAvailable !== null && (
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${sentinelAvailable ? 'bg-[#eaf2ee] text-[#0f4c3a]' : 'bg-slate-100 text-slate-600'}`}>
                      {sentinelAvailable ? 'Sentinel-2 Live' : 'Offline Heuristic'}
                    </span>
                  )}
                  {falsePositivesMitigated > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                      <Sparkle size={11} weight="duotone" /> {falsePositivesMitigated} shade/cloud false-positive{falsePositivesMitigated > 1 ? 's' : ''} cleared
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Verified Capacity Ceiling: <strong className="tabular-nums">{report.massBalance.verifiedCapacityKg.toLocaleString()} kg</strong> vs Offered: <strong className="tabular-nums">{report.massBalance.declaredNetMassKg.toLocaleString()} kg</strong>
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={copyVerdictSummary}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#e5e4de] bg-[#fafaf8] text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-100"
                >
                  <Copy size={14} weight="duotone" /> Copy Verdict
                </button>
                <button
                  onClick={createShipmentFromPlots}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0f4c3a] text-white rounded-xl text-xs font-bold hover:bg-[#0b3b2d]"
                >
                  Create Shipment <ArrowRight size={14} weight="bold" />
                </button>
              </div>
            </div>

            {/* Summary KPI row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Compliance Score', value: `${report.score}%`, tone: report.score >= 80 ? 'text-emerald-700' : 'text-amber-700' },
                { label: 'Plots Screened', value: String(plotCount), tone: 'text-slate-900' },
                { label: 'Total Area', value: `${totalScreenedHa} ha`, tone: 'text-[#0f4c3a]' },
                { label: 'Capacity Ceiling', value: `${report.massBalance.verifiedCapacityKg.toLocaleString()} kg`, tone: 'text-slate-900' },
              ].map((kpi) => (
                <div key={kpi.label} className="p-3 rounded-xl bg-[#fafaf8] border border-[#e5e4de]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{kpi.label}</p>
                  <p className={`text-lg font-extrabold mt-0.5 tabular-nums ${kpi.tone}`}>{kpi.value}</p>
                </div>
              ))}
            </div>

            {duplicates.length > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1">
                <p className="font-bold">Duplicate / Overlapping Coordinates Detected ({duplicates.length}):</p>
                {duplicates.slice(0, 5).map((d, i) => <p key={i}>• {d}</p>)}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.gates.map((g) => (
                <div key={g.id} className="p-3 rounded-xl bg-[#fafaf8] border border-[#e5e4de]">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 mb-1">
                    {g.passed ? <CheckCircle size={15} weight="duotone" className="text-emerald-600" /> : <XCircle size={15} weight="duotone" className="text-red-600" />}
                    {g.label}
                  </div>
                  <p className="text-xs text-slate-600">{g.detail}</p>
                </div>
              ))}
            </div>

            {checkedPlots.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <div className="lg:col-span-3 rounded-xl overflow-hidden border border-[#e5e4de]">
                  <FarmerMap
                    farmers={checkedPlots.map((p, i) => ({
                      id: String(p.id ?? `pre-${i}`),
                      farmer_name: String(p.farmer_name ?? `Plot ${i + 1}`),
                      gps_latitude: Number(p.gps_latitude ?? 0),
                      gps_longitude: Number(p.gps_longitude ?? 0),
                      land_area_hectares: Number(p.land_area_hectares ?? 1),
                      satellite_status: String(p.satellite_status ?? 'pending'),
                      deforestation_detected: Boolean(p.deforestation_detected),
                      satellite_checked_at: null,
                      village: null,
                      district: null,
                      state: null,
                      crop_type: null,
                      shipment_id: '',
                      geometry_geojson: p.geometry_geojson ?? null,
                    }))}
                    height={300}
                    selectedFarmerId={selectedPlotId}
                    onFarmerClick={(farmer) => setSelectedPlotId(farmer.id)}
                  />
                </div>
                <div className="lg:col-span-2 border border-[#e5e4de] rounded-xl overflow-hidden flex flex-col max-h-[300px]">
                  <div className="px-3 py-2 bg-[#fafaf8] border-b border-[#e5e4de] flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Plot Breakdown</span>
                    <div className="flex items-center gap-1">
                      {(['all', 'flagged'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setPlotFilter(f)}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold capitalize ${plotFilter === f ? 'bg-[#0f4c3a] text-white' : 'text-slate-600 hover:bg-slate-200'}`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-y-auto divide-y divide-slate-100">
                    {visiblePlots.length === 0 ? (
                      <p className="p-4 text-xs text-slate-400 text-center">No flagged plots in this batch.</p>
                    ) : (
                      visiblePlots.map((p) => {
                        const isFlagged = p.deforestation_detected || p.satellite_status === 'risk' || p.satellite_status === 'failed';
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedPlotId(p.id)}
                            className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors ${selectedPlotId === p.id ? 'bg-[#eaf2ee]' : ''}`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 truncate flex items-center gap-1">
                                <MapPin size={12} weight="duotone" className="text-slate-400 shrink-0" />
                                {p.farmer_name}
                              </p>
                              <p className="text-[11px] text-slate-500 tabular-nums">
                                {Number(p.land_area_hectares).toFixed(2)} ha
                                {p.ndvi_2020 != null && p.ndvi_current != null ? ` · NDVI ${Number(p.ndvi_2020).toFixed(2)}→${Number(p.ndvi_current).toFixed(2)}` : ''}
                              </p>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 capitalize ${isFlagged ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {p.satellite_status}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
