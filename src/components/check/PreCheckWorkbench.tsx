'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Upload,
  MapPin,
  FileSpreadsheet,
  FileCode2,
  Wrench,
  Download,
  FileText,
  Share2,
  Satellite,
  Plus,
  Trash2,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Loader2,
  Info,
  RotateCcw,
  MessageCircle,
  Lock,
  ShieldAlert,
  Copy,
  ExternalLink,
  Printer,
} from 'lucide-react';
import {
  EUDR_COMMODITIES,
  MAX_FREE_PLOTS,
  PRECHECK_DEMO_PRESETS,
  autoHealPreCheckPlots,
  buildShareableSummary,
  buildWhatsAppResurveyMessage,
  computeCentroid,
  computeInputChecksum,
  countDecimalPlaces,
  decimalPrecisionMeters,
  evaluatePreCheck,
  findSelfIntersectionVertices,
  parseKmlForAudit,
  parseMessyCsvForAudit,
  parseRawGeoJsonForAudit,
  type EudrCommodity,
  type PreCheckDemoPreset,
  type PreCheckPlot,
  type SatelliteScreenResult,
} from '@/lib/eudrPreCheckEngine';
import { parseKmlOrGpxXml, parseShapefileZip } from '@/lib/spatialPowerTools';
import { normalizeCoordinatePair, parseAreaToHectares } from '@/lib/eudrInputNormalizer';
import { downloadPreCheckPdf } from '@/lib/preCheckPdf';

const PreCheckMap = dynamic(() => import('./PreCheckMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] w-full rounded-2xl border border-[#e5e4de] bg-[#092f24] flex items-center justify-center text-[#b3d1c2] text-sm font-medium">
      Loading satellite map…
    </div>
  ),
});

/** Crisp inline SVG plot shape thumbnail with self-intersection vertices marked */
function PlotShapePreview({ plot, status }: { plot: PreCheckPlot; status: 'ready' | 'warning' | 'error' }) {
  const stroke = status === 'error' ? '#e11d48' : status === 'warning' ? '#d97706' : '#0f4c3a';
  const fill = status === 'error' ? '#ffe4e6' : status === 'warning' ? '#fef3c7' : '#eaf2ee';

  if (plot.geometry.type === 'Point') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12 rounded-xl border border-[#e5e4de] bg-[#fafaf8] shrink-0" aria-label="Point plot preview">
        <circle cx="32" cy="32" r="18" fill={fill} stroke={stroke} strokeWidth="1" strokeDasharray="3 3" />
        <circle cx="32" cy="32" r="5" fill={stroke} />
      </svg>
    );
  }

  const ring =
    plot.geometry.type === 'Polygon'
      ? plot.geometry.coordinates[0] || []
      : plot.geometry.coordinates[0]?.[0] || [];
  if (ring.length < 3) {
    return (
      <div className="w-12 h-12 rounded-xl border border-[#e5e4de] bg-[#fafaf8] shrink-0 flex items-center justify-center text-[9px] text-slate-400">
        N/A
      </div>
    );
  }

  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const project = ([x, y]: number[]): [number, number] => [
    8 + ((x - minX) / span) * 48,
    56 - ((y - minY) / span) * 48,
  ];

  const polyPoints = ring.map((pt) => project(pt).join(',')).join(' ');
  const crossings = findSelfIntersectionVertices(ring);

  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 rounded-xl border border-[#e5e4de] bg-[#fafaf8] shrink-0" aria-label="Polygon shape preview">
      <polygon points={polyPoints} fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      {crossings.slice(0, 6).map((pt, i) => {
        const [cx, cy] = project(pt);
        return <circle key={i} cx={cx} cy={cy} r="3.2" fill="#e11d48" stroke="#fff" strokeWidth="1" />;
      })}
    </svg>
  );
}

type InputMode = 'pins' | 'csv' | 'file';

export default function PreCheckWorkbench() {
  const [mode, setMode] = useState<InputMode>('csv');
  const [originCountry, setOriginCountry] = useState('IN');
  const [commodity, setCommodity] = useState<EudrCommodity>('coffee');

  // Preserve original vs proposed healed geometry (never silently overwrite!)
  const [originalPlots, setOriginalPlots] = useState<PreCheckPlot[]>([]);
  const [plots, setPlots] = useState<PreCheckPlot[]>([]);
  const [viewingOriginal, setViewingOriginal] = useState(false);
  const [checksum, setChecksum] = useState<string>('');

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  // Input buffers
  const [csvText, setCsvText] = useState('');
  const [geoText, setGeoText] = useState('');
  const [pinName, setPinName] = useState('');
  const [pinLat, setPinLat] = useState('');
  const [pinLng, setPinLng] = useState('');
  const [pinArea, setPinArea] = useState('');

  // Auto-heal tracking
  const [healedFixes, setHealedFixes] = useState<string[]>([]);

  // Explicit privacy consent for optional server-side Dec 2020 screening
  const [screenConsent, setScreenConsent] = useState(false);
  const [screening, setScreening] = useState(false);
  const [screenMeta, setScreenMeta] = useState<{
    sentinelLiveActive: boolean;
    checkedAt: string;
  } | null>(null);

  // Export / share state
  const [exportingPdf, setExportingPdf] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);
  const [copiedGeoJson, setCopiedGeoJson] = useState(false);
  const [issueFilter, setIssueFilter] = useState<'all' | 'error' | 'warning' | 'info' | 'fixable'>('all');
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activePlots = viewingOriginal && originalPlots.length > 0 ? originalPlots : plots;

  const report = useMemo(() => {
    if (activePlots.length === 0) return null;
    return evaluatePreCheck(activePlots, originCountry, commodity);
  }, [activePlots, originCountry, commodity]);

  // Compute SHA-256 input checksum whenever raw plots change
  useEffect(() => {
    if (originalPlots.length === 0) return;
    let cancelled = false;
    computeInputChecksum(JSON.stringify(originalPlots.map((p) => p.geometry))).then((hash) => {
      if (!cancelled) setChecksum(hash);
    });
    return () => {
      cancelled = true;
    };
  }, [originalPlots]);

  const activeChecksum = originalPlots.length === 0 ? '' : checksum;

  const setLoadedPlots = (next: PreCheckPlot[]) => {
    setOriginalPlots(next);
    setPlots(next);
    setViewingOriginal(false);
  };

  const resetFeedback = () => {
    setErrorMsg(null);
    setNoticeMsg(null);
    setHealedFixes([]);
    setScreenMeta(null);
    setViewingOriginal(false);
  };

  const handleLoadPreset = (preset: PreCheckDemoPreset) => {
    resetFeedback();
    setSelectedIndex(null);
    if (preset.mode === 'csv') {
      setMode('csv');
      setCsvText(preset.content);
      const { plots: parsed, truncatedCount } = parseMessyCsvForAudit(preset.content, originCountry);
      setLoadedPlots(parsed);
      if (truncatedCount > 0) {
        setNoticeMsg(`Free pre-check inspects up to ${MAX_FREE_PLOTS} plots. Loaded first ${MAX_FREE_PLOTS}.`);
      }
    } else {
      setMode('file');
      setGeoText(preset.content);
      const parsed = parseRawGeoJsonForAudit(preset.content, originCountry);
      setLoadedPlots(parsed);
    }
  };

  const handleParseCsv = (text: string) => {
    setCsvText(text);
    resetFeedback();
    if (!text.trim()) {
      setLoadedPlots([]);
      return;
    }
    const { plots: parsed, skippedRows, truncatedCount } = parseMessyCsvForAudit(text, originCountry);
    if (parsed.length === 0) {
      setLoadedPlots([]);
      setErrorMsg('Could not detect GPS coordinates. Try "Name, Lat, Lng, Area" or click a demo preset above.');
      return;
    }
    setLoadedPlots(parsed);
    const notes: string[] = [];
    if (skippedRows > 0) notes.push(`Skipped ${skippedRows} unparseable row(s).`);
    if (truncatedCount > 0) {
      notes.push(`Showing first ${MAX_FREE_PLOTS} plots (sign up free to audit unlimited batches).`);
    }
    if (notes.length > 0) setNoticeMsg(notes.join(' '));
  };

  const handleParseGeoText = (text: string) => {
    setGeoText(text);
    resetFeedback();
    const trimmed = text.trim();
    if (!trimmed) {
      setLoadedPlots([]);
      return;
    }
    try {
      const parsed = trimmed.startsWith('<')
        ? parseKmlForAudit(trimmed, originCountry)
        : parseRawGeoJsonForAudit(trimmed, originCountry);
      if (parsed.length === 0) {
        setLoadedPlots([]);
        setErrorMsg('No valid Point, Polygon, or MultiPolygon features found.');
        return;
      }
      setLoadedPlots(parsed);
    } catch (err) {
      setLoadedPlots([]);
      setErrorMsg(err instanceof Error ? err.message : 'Invalid GeoJSON/KML syntax.');
    }
  };

  const handleFile = async (file: File | null) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setErrorMsg('File exceeds the 25 MB EU TRACES NT limit. Split it into smaller batches first.');
      return;
    }
    setMode('file');
    resetFeedback();
    const lower = file.name.toLowerCase();
    try {
      if (lower.endsWith('.zip')) {
        const buf = await file.arrayBuffer();
        const shpRows = await parseShapefileZip(buf);
        if (shpRows.length === 0) {
          setErrorMsg('No Point or Polygon features found inside Shapefile .zip.');
          setLoadedPlots([]);
          return;
        }
        const capped = shpRows.slice(0, MAX_FREE_PLOTS).map((f, idx) => ({
          id: `shp-${Date.now()}-${idx}`,
          name: f.name,
          geometry: f.geometry,
          areaHa: f.areaHa,
          country: originCountry,
          rawMinDecimals: 6,
        }));
        setLoadedPlots(capped);
        setGeoText(`// Loaded ${capped.length} feature(s) from ${file.name}`);
        if (shpRows.length > MAX_FREE_PLOTS) {
          setNoticeMsg(`Loaded first ${MAX_FREE_PLOTS} of ${shpRows.length} plots from Shapefile.`);
        }
        return;
      }

      const text = await file.text();
      if (lower.endsWith('.csv') || lower.endsWith('.tsv') || lower.endsWith('.txt')) {
        setMode('csv');
        handleParseCsv(text);
        return;
      }
      setGeoText(text.slice(0, 200_000));
      if (lower.endsWith('.gpx') || lower.endsWith('.kml')) {
        const doc = new DOMParser().parseFromString(text, 'application/xml');
        const parsed = parseKmlOrGpxXml(doc, lower.endsWith('.gpx') ? 'gpx' : 'kml');
        if (parsed.length === 0) {
          setErrorMsg(`No valid features found in ${file.name}.`);
          setLoadedPlots([]);
          return;
        }
        setLoadedPlots(
          parsed.slice(0, MAX_FREE_PLOTS).map((f, idx) => ({
            id: `xml-${Date.now()}-${idx}`,
            name: f.name,
            geometry: f.geometry,
            areaHa: f.areaHa,
            country: originCountry,
            rawMinDecimals: 6,
          }))
        );
        if (parsed.length > MAX_FREE_PLOTS) {
          setNoticeMsg(`Loaded first ${MAX_FREE_PLOTS} of ${parsed.length} plots from ${file.name}.`);
        }
        return;
      }
      handleParseGeoText(text);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not parse uploaded file.');
      setLoadedPlots([]);
    }
  };

  const handleAddManualPin = () => {
    setErrorMsg(null);
    if (plots.length >= MAX_FREE_PLOTS) {
      setErrorMsg(`Free check supports up to ${MAX_FREE_PLOTS} plots. Remove one to add another.`);
      return;
    }
    const rawMinDecimals = Math.min(countDecimalPlaces(pinLat), countDecimalPlaces(pinLng));
    const coords = normalizeCoordinatePair(pinLat, pinLng);
    if (coords.latitude === null || coords.longitude === null) {
      setErrorMsg(coords.error || 'Enter valid latitude & longitude (decimal or DMS).');
      return;
    }
    const areaParsed = parseAreaToHectares(pinArea);
    const newPlot: PreCheckPlot = {
      id: `pin-${Date.now()}`,
      name: pinName.trim() || `Plot #${plots.length + 1}`,
      geometry: { type: 'Point', coordinates: [coords.longitude, coords.latitude] },
      areaHa: areaParsed.hectares ?? 0,
      country: originCountry,
      rawMinDecimals: coords.parsedFromDms ? 6 : rawMinDecimals,
      areaNote: areaParsed.autoConverted
        ? `Auto-converted from ${pinArea} (${areaParsed.unitDetected}) → ${(areaParsed.hectares ?? 0).toFixed(2)} ha`
        : undefined,
      flags: {
        swappedOnParse: coords.swapped,
        dmsOnParse: coords.parsedFromDms,
      },
    };
    const next = [...plots, newPlot];
    setLoadedPlots(next);
    setSelectedIndex(next.length - 1);
    setPinName('');
    setPinLat('');
    setPinLng('');
    setPinArea('');
    setHealedFixes([]);
  };

  const handleMapPin = useCallback(
    (lat: number, lng: number) => {
      setPlots((prev) => {
        if (prev.length >= MAX_FREE_PLOTS) {
          setErrorMsg(`Free check is capped at ${MAX_FREE_PLOTS} plots. Sign up free for unlimited plots.`);
          return prev;
        }
        setErrorMsg(null);
        setHealedFixes([]);
        const nextPlot: PreCheckPlot = {
          id: `map-${Date.now()}`,
          name: `Map Pin #${prev.length + 1}`,
          geometry: { type: 'Point', coordinates: [lng, lat] },
          areaHa: 1.5,
          country: originCountry,
          rawMinDecimals: 6,
        };
        const next = [...prev, nextPlot];
        setOriginalPlots(next);
        setSelectedIndex(prev.length);
        return next;
      });
    },
    [originCountry]
  );

  const handleAutoHeal = () => {
    if (plots.length === 0) return;
    const { healedPlots, fixesApplied } = autoHealPreCheckPlots(plots, originCountry);
    setPlots(healedPlots);
    setViewingOriginal(false);
    setHealedFixes(fixesApplied);
  };

  const handleScreenForestCover = async () => {
    if (activePlots.length === 0 || !screenConsent) return;
    setScreening(true);
    setErrorMsg(null);
    try {
      const payload = {
        plots: activePlots.map((p) => {
          const c = computeCentroid(p.geometry);
          return {
            id: p.id,
            lat: c.lat,
            lng: c.lng,
            geometry: p.geometry,
          };
        }),
      };
      const res = await fetch('/api/public/eudr-precheck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        checkedAt?: string;
        sentinelLiveActive?: boolean;
        results?: Array<{ id: string; satellite: SatelliteScreenResult }>;
      };
      if (!res.ok) {
        setErrorMsg(data.error || 'Forest-cover screening failed. Please retry.');
        return;
      }
      const byId = new Map((data.results || []).map((r) => [r.id, r.satellite]));
      const attach = (list: PreCheckPlot[]) =>
        list.map((p) => ({
          ...p,
          satellite: byId.get(p.id) ?? p.satellite,
        }));
      setPlots(attach);
      setOriginalPlots(attach);
      setScreenMeta({
        sentinelLiveActive: Boolean(data.sentinelLiveActive),
        checkedAt: data.checkedAt || new Date().toISOString(),
      });
    } catch {
      setErrorMsg('Network error running Dec 2020 forest-cover screening.');
    } finally {
      setScreening(false);
    }
  };

  const handleDownloadGeoJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report.geoJson, null, 2)], {
      type: 'application/geo+json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eudr-${commodity}-${viewingOriginal ? 'original' : 'proposed-fix'}-${new Date().toISOString().slice(0, 10)}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = async () => {
    if (!report || activePlots.length === 0) return;
    setExportingPdf(true);
    try {
      await downloadPreCheckPdf(activePlots, report, { checksum: activeChecksum });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleCopySummary = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(buildShareableSummary(report));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2400);
    } catch {
      setErrorMsg('Could not copy summary to clipboard.');
    }
  };

  const handleCopyWhatsApp = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(buildWhatsAppResurveyMessage(activePlots, report));
      setCopiedWhatsApp(true);
      setTimeout(() => setCopiedWhatsApp(false), 2400);
    } catch {
      setErrorMsg('Could not copy WhatsApp instructions.');
    }
  };

  const handleCopyGeoJson = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(report.geoJson, null, 2));
      setCopiedGeoJson(true);
      setTimeout(() => setCopiedGeoJson(false), 2400);
    } catch {
      setErrorMsg('Could not copy GeoJSON.');
    }
  };

  const handleDownloadSampleCsv = () => {
    const preset = PRECHECK_DEMO_PRESETS.find((p) => p.id === 'messy-coffee');
    if (!preset) return;
    const blob = new Blob([preset.content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eudr-sample-messy-coffee.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredIssues = useMemo(() => {
    if (!report) return [];
    if (issueFilter === 'all') return report.issues;
    if (issueFilter === 'fixable') return report.issues.filter((i) => i.fixable);
    return report.issues.filter((i) => i.severity === issueFilter);
  }, [report, issueFilter]);

  const handleReset = () => {
    setLoadedPlots([]);
    setCsvText('');
    setGeoText('');
    setSelectedIndex(null);
    setScreenConsent(false);
    resetFeedback();
  };

  return (
    <div className="space-y-6">
      {/* Input Card */}
      <div className="bg-white border border-[#e5e4de] rounded-3xl p-5 sm:p-7 shadow-[0_2px_20px_rgba(15,76,58,0.04)]">
        {/* Mode Tabs + Context (Commodity + Origin Country) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#e5e4de]">
          <div className="inline-flex p-1 rounded-xl bg-[#f2f1ec] border border-[#e5e4de] w-full lg:w-auto">
            {(
              [
                { id: 'pins', label: 'Drop GPS Pins', icon: MapPin },
                { id: 'csv', label: 'Messy CSV / Paste', icon: FileSpreadsheet },
                { id: 'file', label: 'GeoJSON / KML / SHP', icon: FileCode2 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`flex-1 lg:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                    active ? 'bg-white text-[#0f4c3a] shadow-sm' : 'text-slate-600 hover:text-[#0d1411]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 text-slate-600 font-medium">
              Commodity:
              <select
                value={commodity}
                onChange={(e) => setCommodity(e.target.value as EudrCommodity)}
                className="px-2.5 py-1.5 rounded-lg border border-[#d4d3cb] bg-[#fafaf8] font-semibold text-[#0d1411] focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/30"
              >
                {EUDR_COMMODITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} ({c.hsHint})
                  </option>
                ))}
              </select>
            </label>
            <label className="inline-flex items-center gap-2 text-slate-600 font-medium">
              Origin:
              <input
                value={originCountry}
                onChange={(e) => setOriginCountry(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2))}
                maxLength={2}
                aria-label="Origin country ISO-2 code"
                className="w-12 px-2 py-1.5 rounded-lg border border-[#d4d3cb] font-mono font-bold text-center text-[#0d1411] bg-[#fafaf8] focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/30"
              />
            </label>
            {plots.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 font-medium transition"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>
        </div>

        {/* 1-Click Demo Presets */}
        <div className="flex flex-wrap items-center gap-2 py-4">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
            <Sparkles className="w-3.5 h-3.5 text-[#0f4c3a]" /> Try Instant Demo:
          </span>
          {PRECHECK_DEMO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleLoadPreset(preset)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#d4d3cb] bg-[#fafaf8] hover:bg-[#eaf2ee] hover:border-[#84b39c] text-xs font-semibold text-[#0d1411] transition"
            >
              <span>{preset.label}</span>
              <span className="text-[10px] font-medium text-slate-500">· {preset.subtitle}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold text-[#0f4c3a] hover:bg-[#eaf2ee] transition"
          >
            <Download className="w-3 h-3" /> Sample CSV
          </button>
        </div>

        {/* Input Panel Body */}
        {mode === 'pins' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                value={pinName}
                onChange={(e) => setPinName(e.target.value)}
                placeholder="Plot / Farmer name"
                className="sm:col-span-3 px-3 py-2.5 rounded-xl border border-[#d4d3cb] bg-[#fafaf8] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/30"
              />
              <input
                value={pinLat}
                onChange={(e) => setPinLat(e.target.value)}
                placeholder="Latitude (e.g. 12.421562)"
                className="sm:col-span-3 px-3 py-2.5 rounded-xl border border-[#d4d3cb] bg-[#fafaf8] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/30"
              />
              <input
                value={pinLng}
                onChange={(e) => setPinLng(e.target.value)}
                placeholder="Longitude (e.g. 75.738194)"
                className="sm:col-span-3 px-3 py-2.5 rounded-xl border border-[#d4d3cb] bg-[#fafaf8] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/30"
              />
              <input
                value={pinArea}
                onChange={(e) => setPinArea(e.target.value)}
                placeholder="Area (ha/acres)"
                className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-[#d4d3cb] bg-[#fafaf8] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/30"
              />
              <button
                type="button"
                onClick={handleAddManualPin}
                disabled={plots.length >= MAX_FREE_PLOTS}
                className="sm:col-span-1 inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-[#0f4c3a] text-white text-sm font-semibold hover:bg-[#0b3b2d] disabled:opacity-50 transition"
              >
                <Plus className="w-4 h-4" />
                <span className="sm:hidden">Add Pin</span>
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Supports decimal, DMS (<code className="font-mono text-[11px]">12°25&apos;17.6&quot;N</code>), swapped lat/lng, Indian land units (acres, cents, gunthas), or click the satellite map below ({plots.length}/{MAX_FREE_PLOTS} plots).
            </p>
          </div>
        )}

        {mode === 'csv' && (
          <div className="space-y-2.5">
            <textarea
              value={csvText}
              onChange={(e) => handleParseCsv(e.target.value)}
              rows={5}
              placeholder={`Paste messy Excel / WhatsApp / CSV rows here (up to 5 plots)…\n\nExample:\nFarmer Name, Latitude, Longitude, Land Area\nCoorg Estate A, 12.421562, 75.738194, 2.4 acres\nKodagu Plot B, 12.419, 75.734, 1.8 ha`}
              className="w-full rounded-2xl border border-[#d4d3cb] bg-[#fafaf8] p-4 font-mono text-xs leading-relaxed text-[#0d1411] focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/30"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>100% browser-local parsing — files never leave your device for geometry checks.</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-[#0f4c3a] font-semibold hover:underline"
              >
                <Upload className="w-3.5 h-3.5" /> Or upload a .csv file
              </button>
            </div>
          </div>
        )}

        {mode === 'file' && (
          <div className="space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFile(e.dataTransfer.files?.[0] || null);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
                isDragging
                  ? 'border-[#0f4c3a] bg-[#eaf2ee]'
                  : 'border-[#d4d3cb] bg-[#fafaf8] hover:border-[#84b39c] hover:bg-[#f2f1ec]'
              }`}
            >
              <Upload className="w-6 h-6 text-[#0f4c3a] mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#0d1411]">
                Drop <span className="font-mono">.geojson</span>, <span className="font-mono">.kml</span>,{' '}
                <span className="font-mono">.gpx</span>, <span className="font-mono">.csv</span>, or Shapefile{' '}
                <span className="font-mono">.zip</span>
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Max 25 MB (EU TRACES NT limit). Zero server upload for geometry validation.
              </p>
            </div>
            <textarea
              value={geoText}
              onChange={(e) => handleParseGeoText(e.target.value)}
              rows={4}
              placeholder="Or paste raw GeoJSON FeatureCollection / KML XML directly…"
              className="w-full rounded-2xl border border-[#d4d3cb] bg-[#fafaf8] p-3.5 font-mono text-xs text-[#0d1411] focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/30"
            />
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".geojson,.json,.kml,.gpx,.zip,.csv,.tsv,.txt"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0] || null);
            e.target.value = '';
          }}
        />

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
        {noticeMsg && (
          <div className="mt-4 flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{noticeMsg}</span>
          </div>
        )}
      </div>

      {/* Results Dashboard */}
      {report && (
        <>
          {/* 3 Independent Scores + Honest Status + Hard Blockers */}
          <div className="bg-white border border-[#e5e4de] rounded-3xl p-5 sm:p-7 shadow-[0_2px_20px_rgba(15,76,58,0.04)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Independent Assessment · Not a Legal Compliance Certificate
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#0d1411] mt-0.5">
                  {report.verdict}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500">
                {activeChecksum && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#f2f1ec] border border-[#e5e4de]">
                    SHA-256: <strong className="text-[#0d1411]">{activeChecksum}</strong>
                  </span>
                )}
                {healedFixes.length > 0 && (
                  <div className="inline-flex rounded-lg border border-[#d4d3cb] overflow-hidden font-sans font-semibold">
                    <button
                      type="button"
                      onClick={() => setViewingOriginal(true)}
                      className={`px-2.5 py-1 text-[11px] ${
                        viewingOriginal ? 'bg-[#0d1411] text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      Original
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewingOriginal(false)}
                      className={`px-2.5 py-1 text-[11px] ${
                        !viewingOriginal ? 'bg-[#0f4c3a] text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      Proposed Fix
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 3 Independent Domain Score Cards (NEVER blended into a misleading %) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {report.independentScores.map((sc) => {
                const tone =
                  sc.status === 'pass'
                    ? { bg: 'bg-[#eaf2ee]/70', border: 'border-[#b3d1c2]', text: 'text-[#0f4c3a]', badge: 'bg-[#0f4c3a] text-white' }
                    : sc.status === 'review'
                      ? { bg: 'bg-amber-50/70', border: 'border-amber-200', text: 'text-amber-800', badge: 'bg-amber-600 text-white' }
                      : { bg: 'bg-rose-50/70', border: 'border-rose-200', text: 'text-rose-700', badge: 'bg-rose-600 text-white' };
                return (
                  <div key={sc.key} className={`rounded-2xl border p-4 ${tone.bg} ${tone.border}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        {sc.label}
                      </span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${tone.badge}`}>
                        {sc.status}
                      </span>
                    </div>
                    <div className={`text-3xl font-extrabold font-display tabular-nums mt-1.5 ${tone.text}`}>
                      {sc.score}
                      <span className="text-sm font-semibold opacity-60"> /100</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{sc.note}</p>
                  </div>
                );
              })}
            </div>

            {/* Separate Dec 2020 Environmental Screening Bar */}
            <div
              className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
                report.environmentalStatus === 'clear_live'
                  ? 'bg-[#eaf2ee] border-[#b3d1c2] text-[#0f4c3a]'
                  : report.environmentalStatus === 'protected_area' || report.environmentalStatus === 'alert'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-[#fafaf8] border-[#e5e4de] text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
                <Satellite className="w-4 h-4 shrink-0" />
                <span>
                  Dec 31, 2020 Forest-Cover Screening: <strong>{report.environmentalLabel}</strong>
                </span>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={screenConsent}
                  onChange={(e) => setScreenConsent(e.target.checked)}
                  className="rounded border-slate-300 text-[#0f4c3a] focus:ring-[#0f4c3a]"
                />
                <Lock className="w-3 h-3 text-[#0f4c3a]" />
                <span>I consent to sending these coordinates for temporary screening (not stored).</span>
              </label>
            </div>

            {/* Hard Blockers */}
            {report.hardBlockers.length > 0 && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-800 mb-2">
                  <ShieldAlert className="w-4 h-4" /> Hard Blockers (Cannot Be Averaged Away)
                </p>
                <ul className="space-y-1 text-xs text-rose-900 font-medium">
                  {report.hardBlockers.map((b) => (
                    <li key={b}>• {b}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Action Bar */}
            <div className="pt-2 border-t border-[#e5e4de] flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleAutoHeal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d1411] text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition"
              >
                <Wrench className="w-4 h-4" />
                Propose Auto-Fix
              </button>

              <button
                type="button"
                onClick={handleScreenForestCover}
                disabled={screening || !screenConsent}
                title={!screenConsent ? 'Check the privacy consent box above to run Dec 2020 screening' : undefined}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f4c3a] text-white text-xs sm:text-sm font-semibold hover:bg-[#0b3b2d] disabled:opacity-45 disabled:cursor-not-allowed transition"
              >
                {screening ? <Loader2 className="w-4 h-4 animate-spin" /> : <Satellite className="w-4 h-4" />}
                {screening ? 'Screening…' : 'Screen Dec 2020 Forest Cover'}
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={exportingPdf}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#eaf2ee] text-[#0f4c3a] border border-[#b3d1c2] text-xs sm:text-sm font-semibold hover:bg-[#d6e7de] disabled:opacity-60 transition"
              >
                <FileText className="w-4 h-4" />
                {exportingPdf ? 'Building PDF…' : 'PDF Report'}
              </button>

              <button
                type="button"
                onClick={handleDownloadGeoJson}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0d1411] border border-[#d4d3cb] text-xs sm:text-sm font-semibold hover:bg-[#fafaf8] transition"
              >
                <Download className="w-4 h-4" />
                {viewingOriginal ? 'Original GeoJSON' : 'Cleaned GeoJSON'}
              </button>

              <button
                type="button"
                onClick={handleCopyGeoJson}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white text-slate-700 border border-[#d4d3cb] text-xs sm:text-sm font-semibold hover:bg-[#fafaf8] transition"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedGeoJson ? 'Copied JSON!' : 'Copy JSON'}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white text-slate-700 border border-[#d4d3cb] text-xs sm:text-sm font-semibold hover:bg-[#fafaf8] transition print:hidden"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>

              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs sm:text-sm font-semibold hover:bg-emerald-100 transition"
              >
                <MessageCircle className="w-4 h-4 text-emerald-700" />
                {copiedWhatsApp ? 'Copied!' : 'WhatsApp Re-Survey'}
              </button>

              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white text-slate-700 border border-[#d4d3cb] text-xs sm:text-sm font-semibold hover:bg-[#fafaf8] transition ml-auto"
              >
                <Share2 className="w-4 h-4" />
                {copiedSummary ? 'Copied!' : 'Copy Summary'}
              </button>
            </div>

            {healedFixes.length > 0 && (
              <div className="p-4 rounded-2xl bg-[#eaf2ee] border border-[#b3d1c2]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0f4c3a] mb-2">
                  Proposed Fixes Applied (Original Preserved — Toggle Above to Compare)
                </p>
                <ul className="space-y-1">
                  {healedFixes.map((fix) => (
                    <li key={fix} className="flex items-center gap-2 text-xs text-[#0d1411]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0f4c3a] shrink-0" />
                      {fix}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {screenMeta && (
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <ShieldCheck className="w-4 h-4 text-[#0f4c3a] shrink-0" />
                <span>
                  {screenMeta.sentinelLiveActive
                    ? 'Live Sentinel-2/1 + WDPA screening complete (still requires human/legal review before DDS filing).'
                    : 'WDPA core reserve screen complete. Full Sentinel-2 + Sentinel-1 SAR Dec 2020 verification is included in your free NatureXpress account.'}
                </span>
              </div>
            )}
          </div>

          {/* Interactive Map + Plot Cards with Inline SVG Thumbnails */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <PreCheckMap
                plots={activePlots}
                plotStatuses={report.plotStatuses}
                selectedIndex={selectedIndex}
                pinMode={mode === 'pins' && activePlots.length < MAX_FREE_PLOTS}
                onSelectPlot={setSelectedIndex}
                onAddPin={handleMapPin}
              />
            </div>

            <div className="lg:col-span-5 space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
                Inspected Plots ({activePlots.length}/{MAX_FREE_PLOTS})
              </p>
              {activePlots.map((p, idx) => {
                const st = report.plotStatuses[idx] || 'ready';
                const c = computeCentroid(p.geometry);
                const isSelected = selectedIndex === idx;
                const badgeClass =
                  st === 'ready'
                    ? 'bg-[#eaf2ee] text-[#0f4c3a] border-[#b3d1c2]'
                    : st === 'warning'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200';
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedIndex(idx)}
                    className={`rounded-2xl border p-3.5 cursor-pointer transition bg-white flex items-start gap-3 ${
                      isSelected
                        ? 'border-[#0f4c3a] ring-2 ring-[#0f4c3a]/15'
                        : 'border-[#e5e4de] hover:border-[#84b39c]'
                    }`}
                  >
                    <PlotShapePreview plot={p} status={st} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0d1411] truncate">{p.name}</p>
                          <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                            {Number.isFinite(c.lat) && Number.isFinite(c.lng)
                              ? `${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}`
                              : 'Invalid coordinates'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${badgeClass}`}>
                            {st}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const next = plots.filter((_, i) => i !== idx);
                              setLoadedPlots(next);
                              if (selectedIndex === idx) setSelectedIndex(null);
                            }}
                            aria-label={`Remove ${p.name}`}
                            className="p-1 text-slate-400 hover:text-rose-600 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[10.5px] text-slate-600">
                        <span className="px-2 py-0.5 rounded bg-[#f2f1ec] font-medium">{p.geometry.type}</span>
                        <span className="px-2 py-0.5 rounded bg-[#f2f1ec] font-medium tabular-nums">
                          {p.areaHa > 0 ? `${p.areaHa.toFixed(2)} ha` : 'Area missing'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded font-medium tabular-nums ${
                            p.rawMinDecimals >= 6 ? 'bg-[#eaf2ee] text-[#0f4c3a]' : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {p.rawMinDecimals} dec ({decimalPrecisionMeters(p.rawMinDecimals)})
                        </span>
                        {Number.isFinite(c.lat) && Number.isFinite(c.lng) && (
                          <a
                            href={`https://www.google.com/maps?q=${c.lat},${c.lng}&t=k`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#d4d3cb] text-[#0f4c3a] font-semibold hover:bg-[#eaf2ee]"
                          >
                            Maps <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        {st === 'error' && (
                          <a
                            href={`https://wa.me/?text=${encodeURIComponent(
                              `EUDR GPS Re-Survey needed for "${p.name}" (${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}). Issue: ${report.issues
                                .filter((i) => i.plotIndex === idx && i.severity === 'error')
                                .map((i) => i.title)
                                .join('; ')}. Please capture 6+ decimals (or full polygon if >4 ha).`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold hover:bg-emerald-100"
                          >
                            <MessageCircle className="w-2.5 h-2.5" /> Field WA
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Error Report + Missing Evidence Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white border border-[#e5e4de] rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-lg font-extrabold font-display text-[#0d1411]">
                  Polygon &amp; Rule Findings
                </h2>
                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  {report.vertexCount.toLocaleString()} vertices · {(report.byteSize / 1024).toFixed(1)} KB / 25 MB
                </span>
              </div>

              {report.issues.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 mb-4">
                  {(
                    [
                      { id: 'all', label: `All (${report.issues.length})` },
                      { id: 'error', label: `Errors (${report.errorCount})` },
                      { id: 'warning', label: `Warnings (${report.warningCount})` },
                      { id: 'fixable', label: `Auto-Fixable (${report.issues.filter((i) => i.fixable).length})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setIssueFilter(f.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                        issueFilter === f.id
                          ? 'bg-[#0d1411] text-white border-[#0d1411]'
                          : 'bg-[#fafaf8] text-slate-600 border-[#e5e4de] hover:border-[#84b39c]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}

              {report.issues.length === 0 ? (
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#eaf2ee] border border-[#b3d1c2] text-[#0f4c3a]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <p className="text-xs sm:text-sm font-semibold">
                    Zero blocking geometry or format errors detected. Complete the evidence checklist before filing a DDS.
                  </p>
                </div>
              ) : filteredIssues.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No findings match this filter.</p>
              ) : (
                <ul className="space-y-2.5">
                  {filteredIssues.map((issue, idx) => {
                    const style =
                      issue.severity === 'error'
                        ? {
                            box: 'bg-rose-50/80 border-rose-200 text-rose-950',
                            icon: <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />,
                            tag: 'bg-rose-100 text-rose-700',
                          }
                        : issue.severity === 'warning'
                          ? {
                              box: 'bg-amber-50/80 border-amber-200 text-amber-950',
                              icon: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />,
                              tag: 'bg-amber-100 text-amber-800',
                            }
                          : {
                              box: 'bg-[#f2f1ec] border-[#e5e4de] text-[#0d1411]',
                              icon: <Info className="w-4 h-4 text-[#0f4c3a] shrink-0 mt-0.5" />,
                              tag: 'bg-[#eaf2ee] text-[#0f4c3a]',
                            };
                    return (
                      <li key={`${issue.code}-${issue.plotIndex}-${idx}`} className={`p-3.5 rounded-2xl border flex items-start gap-2.5 ${style.box}`}>
                        {style.icon}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs sm:text-sm font-bold">{issue.title}</span>
                            <span className="text-[11px] opacity-75">· {issue.plotName}</span>
                            {issue.regulationRef && (
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${style.tag}`}>
                                {issue.regulationRef}
                              </span>
                            )}
                          </div>
                          <p className="text-xs opacity-90 mt-1 leading-relaxed">{issue.message}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-[#e5e4de] rounded-3xl p-5 sm:p-6">
              <h2 className="text-lg font-extrabold font-display text-[#0d1411] mb-1">
                Missing Evidence Checklist
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Geolocation alone never proves EUDR compliance. These items are required for a Due Diligence Statement:
              </p>
              <ul className="space-y-2.5">
                {report.evidenceChecklist.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-2.5 p-3 rounded-xl border border-[#e5e4de] bg-[#fafaf8]"
                  >
                    {item.status === 'present' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#0f4c3a] shrink-0 mt-0.5" />
                    ) : item.status === 'unverified' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0d1411]">{item.label}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}

      {!report && mode === 'pins' && (
        <PreCheckMap
          plots={[]}
          plotStatuses={[]}
          selectedIndex={null}
          pinMode
          onAddPin={handleMapPin}
          height={380}
        />
      )}

      {/* Subtle Conversion Banner */}
      <div className="rounded-3xl bg-[#0f4c3a] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#b3d1c2] mb-1.5">
            Managing 50–5,000+ supplier plots?
          </span>
          <h3 className="text-xl sm:text-2xl font-extrabold font-display tracking-tight">
            Move from pre-check to full EUDR compliance workspace.
          </h3>
          <p className="text-sm text-[#d6e7de] mt-1.5 max-w-xl">
            Run Sentinel-2 optical + Sentinel-1 SAR radar Dec 2020 verification, track supplier remediation, auto-generate EU TRACES NT DDS XML, and share QR Export Passports with buyers.
          </p>
        </div>
        <Link
          href="/signup?from=precheck"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0f4c3a] font-bold text-sm hover:bg-[#eaf2ee] transition shrink-0"
        >
          Start Free Account <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
