'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  CheckCircle,
  WarningCircle,
  DownloadSimple,
  Wrench,
  UploadSimple,
  ArrowRight,
  ShieldCheck,
  WhatsappLogo,
  Flask,
  XCircle,
} from '@phosphor-icons/react';
import { buildWhatsAppUrl } from '@/lib/intlConfig';
import {
  autoHealGeometry,
  parseGeoJSONText,
  parseKMLText,
  validateGeoJsonForTraces,
  buildEudrGeoJSON,
  type EUDRGeometry,
} from '@/lib/geojsonUtils';
import {
  parseShapefileZip,
  parseKmlOrGpxXml,
  unkinkSelfIntersectingPolygon,
  detectOverlappingPolygons,
} from '@/lib/spatialPowerTools';

interface AuditRow {
  name: string;
  geometry: EUDRGeometry;
  areaHa: number;
  country: string;
}

export default function FreeGeoJsonFixerPage() {
  const [rawInput, setRawInput] = useState('');
  const [originCountry, setOriginCountry] = useState('IN');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [healedFixes, setHealedFixes] = useState<string[]>([]);
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [isHealed, setIsHealed] = useState(false);

  const handleLoadText = (text: string) => {
    setErrorMsg(null);
    setHealedFixes([]);
    setIsHealed(false);
    const trimmed = text.trim();
    if (!trimmed) {
      setRows([]);
      return;
    }
    try {
      const parsed = trimmed.startsWith('<')
        ? parseKMLText(trimmed)
        : parseGeoJSONText(trimmed);
      if (parsed.length === 0) {
        setErrorMsg('No valid Point, Polygon, or MultiPolygon features found.');
        setRows([]);
        return;
      }
      setRows(
        parsed.map((f) => ({
          name: f.name,
          geometry: f.geometry,
          areaHa: f.areaHa,
          country: originCountry,
        }))
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not parse input file.');
      setRows([]);
    }
  };

  const handleFileUpload = async (file: File | null) => {
    if (!file) return;
    setErrorMsg(null);
    setHealedFixes([]);
    setIsHealed(false);
    const lower = file.name.toLowerCase();
    try {
      if (lower.endsWith('.zip')) {
        const buf = await file.arrayBuffer();
        const shpRows = await parseShapefileZip(buf);
        if (shpRows.length === 0) {
          setErrorMsg('No Point/Polygon features found inside Shapefile .zip.');
          setRows([]);
          return;
        }
        setRows(shpRows.map((f) => ({ ...f, country: originCountry })));
        setRawInput(`// Loaded ${shpRows.length} feature(s) from Shapefile: ${file.name}`);
        return;
      }
      const text = await file.text();
      setRawInput(text.slice(0, 200_000));
      if (lower.endsWith('.gpx') || lower.endsWith('.kml')) {
        const doc = new DOMParser().parseFromString(text, 'application/xml');
        const parsed = parseKmlOrGpxXml(doc, lower.endsWith('.gpx') ? 'gpx' : 'kml');
        if (parsed.length === 0) {
          setErrorMsg(`No valid features found in ${file.name}.`);
          setRows([]);
          return;
        }
        setRows(parsed.map((f) => ({ ...f, country: originCountry })));
        return;
      }
      handleLoadText(text);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not parse uploaded file.');
      setRows([]);
    }
  };

  const currentGeoJson = useMemo(() => {
    if (rows.length === 0) return null;
    if (isHealed) {
      return buildEudrGeoJSON(
        rows.map((r) => ({
          farmer_name: r.name,
          gps_latitude: r.geometry.type === 'Point' ? r.geometry.coordinates[1] : 0,
          gps_longitude: r.geometry.type === 'Point' ? r.geometry.coordinates[0] : 0,
          land_area_hectares: r.areaHa,
          geometry_geojson: r.geometry,
        })),
        originCountry
      );
    }
    return {
      type: 'FeatureCollection' as const,
      features: rows.map((r) => ({
        type: 'Feature' as const,
        properties: {
          ProducerName: r.name,
          ProducerCountry: r.country,
          ...(r.areaHa > 0 ? { Area: r.areaHa } : {}),
        },
        geometry: r.geometry,
      })),
    };
  }, [rows, isHealed, originCountry]);

  const auditReport = useMemo(() => {
    if (!currentGeoJson) return null;
    return validateGeoJsonForTraces(currentGeoJson);
  }, [currentGeoJson]);

  const overlapIssues = useMemo(() => {
    if (rows.length < 2) return [];
    return detectOverlappingPolygons(rows.map((r) => ({ name: r.name, geometry: r.geometry })));
  }, [rows]);

  // Red / Amber / Green readiness triage (strictly separates format validity from legal compliance)
  const triage = useMemo(() => {
    if (rows.length === 0) return null;

    const pointKeyCounts = new Map<string, number>();
    for (const r of rows) {
      if (r.geometry.type === 'Point') {
        const key = `${r.geometry.coordinates[0].toFixed(5)},${r.geometry.coordinates[1].toFixed(5)}`;
        pointKeyCounts.set(key, (pointKeyCounts.get(key) ?? 0) + 1);
      }
    }

    const decimalPlaces = (n: number) => {
      const s = String(n);
      const idx = s.indexOf('.');
      return idx === -1 ? 0 : s.length - idx - 1;
    };

    const issuesByName = new Map<string, Array<{ severity: string; code: string }>>();
    for (const issue of auditReport?.issues ?? []) {
      const list = issuesByName.get(issue.featureName) ?? [];
      list.push({ severity: issue.severity, code: issue.code });
      issuesByName.set(issue.featureName, list);
    }

    let green = 0;
    let amber = 0;
    let red = 0;
    let coordValid = 0;
    let geomValid = 0;
    let areaValid = 0;
    const redPlots: Array<{ name: string; reasons: string[] }> = [];

    for (const r of rows) {
      const reasons: string[] = [];
      let isAmber = false;
      const featIssues = issuesByName.get(r.name) ?? [];

      if (r.geometry.type === 'Point') {
        const [lon, lat] = r.geometry.coordinates;
        const swapped = Math.abs(lon) < 38 && Math.abs(lat) > 65;
        if (Math.abs(lat) > 90 || Math.abs(lon) > 180 || swapped) {
          reasons.push(swapped ? 'Likely swapped lat/lon' : 'Out-of-range coordinates');
        } else {
          coordValid++;
        }
        if (decimalPlaces(lat) < 5 || decimalPlaces(lon) < 5) {
          reasons.push('Low GPS precision (< 5 decimals) — re-capture, do not pad zeros');
        }
        if (r.areaHa > 4) {
          reasons.push(`Single Point on ${r.areaHa} ha plot (EUDR Art. 9 requires Polygon)`);
        } else {
          geomValid++;
        }
        const key = `${lon.toFixed(5)},${lat.toFixed(5)}`;
        if ((pointKeyCounts.get(key) ?? 0) > 1) {
          reasons.push('Duplicate coordinate shared across distinct records');
        }
        if (r.areaHa > 0) areaValid++;
        else isAmber = true;
      } else {
        coordValid++;
        if (r.areaHa > 0) areaValid++;
        const hasError = featIssues.some((i) => i.severity === 'error');
        if (hasError) isAmber = true;
        else geomValid++;
      }

      if (featIssues.some((i) => i.severity === 'warning')) {
        isAmber = true;
      }

      if (reasons.length > 0) {
        red++;
        redPlots.push({ name: r.name, reasons });
      } else if (isAmber) {
        amber++;
      } else {
        green++;
      }
    }

    return {
      total: rows.length,
      green,
      amber,
      red,
      redPlots,
      coordPct: Math.round((coordValid / rows.length) * 100),
      geomPct: Math.round((geomValid / rows.length) * 100),
      areaPct: Math.round((areaValid / rows.length) * 100),
    };
  }, [rows, auditReport]);

  const handleLoadDirtySample = async () => {
    setErrorMsg(null);
    setHealedFixes([]);
    setIsHealed(false);
    try {
      const res = await fetch('/research/indian-coffee-dirty-gps-v1.geojson');
      if (!res.ok) throw new Error('Could not load synthetic sample dataset.');
      const text = await res.text();
      setRawInput(text);
      handleLoadText(text);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load sample dataset.');
    }
  };

  const handleAutoHealAll = () => {
    const applied = new Set<string>();
    const healed = rows.map((r) => {
      const res = autoHealGeometry(r.geometry, 43, r.areaHa > 0 ? r.areaHa : undefined);
      res.fixesApplied.forEach((f) => applied.add(f));
      let finalGeom: EUDRGeometry = res.geometry;
      if (
        finalGeom.type === 'Polygon' &&
        res.fixesApplied.some((f) => f.toLowerCase().includes('self-intersect'))
      ) {
        const unkinked = unkinkSelfIntersectingPolygon(finalGeom);
        finalGeom = unkinked.geometry;
        applied.add(
          unkinked.splitParts > 1
            ? `Auto-unkinked bow-tie polygon into ${unkinked.splitParts} valid parts`
            : 'Auto-unkinked self-intersecting polygon'
        );
      }
      return {
        ...r,
        geometry: finalGeom,
        areaHa: res.areaHa > 0 ? res.areaHa : r.areaHa,
        country: originCountry,
      };
    });
    setRows(healed);
    setHealedFixes(
      applied.size > 0
        ? Array.from(applied)
        : ['Normalized all vertices to 6-decimal RFC 7946 CCW format & TRACES V4 properties.']
    );
    setIsHealed(true);
  };

  const handleDownload = () => {
    if (!currentGeoJson) return;
    const blob = new Blob([JSON.stringify(currentGeoJson, null, 2)], {
      type: 'application/geo+json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `traces-ready-eudr-${new Date().toISOString().slice(0, 10)}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-[#f7f7f4] text-[#0d1411] px-4 py-10 sm:py-16">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#0f4c3a] bg-[#eaf2ee] px-3 py-1 rounded-full border border-[#cce0d6] mb-3">
              <ShieldCheck size={14} weight="duotone" />
              100% Client-Side · Zero Login · Free Forever
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              EU TRACES NT GeoJSON Pre-Flight Fixer
            </h1>
            <p className="text-slate-600 mt-2 max-w-2xl">
              Runs strictly inside your browser — no farm data leaves your device. Catches swapped
              lat/lng, UTM meters, 6-decimal truncation collapse, internal holes, missing Point Area,
              &gt;4 ha polygon violations, and the 25 MB / 1M vertex ceiling.
            </p>
          </div>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 bg-[#0f4c3a] text-white px-5 py-3 rounded-xl font-semibold text-sm hover:bg-[#0b3a2c] transition shrink-0"
          >
            Run Satellite Check Free <ArrowRight size={16} />
          </Link>
        </div>

        <div className="bg-white border border-[#e5e4de] rounded-2xl p-6 shadow-xs mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 bg-[#fafaf8] border border-[#d6d5ce] px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer hover:bg-[#f0efe9]">
                <UploadSimple size={16} />
                Upload .geojson / .kml / .gpx / .zip (Shapefile)
                <input
                  type="file"
                  accept=".geojson,.json,.kml,.gpx,.zip"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e.target.files?.[0] || null)}
                />
              </label>
              <button
                type="button"
                onClick={handleLoadDirtySample}
                className="inline-flex items-center gap-1.5 bg-[#eaf2ee] text-[#0f4c3a] border border-[#cce0d6] px-3.5 py-2 rounded-lg text-xs font-bold hover:bg-[#dcebe3] transition"
              >
                <Flask size={15} weight="duotone" />
                Load Dirty GPS Sample (10 Synthetic Plots)
              </button>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-slate-500 font-medium">Origin Country (ISO-2):</span>
              <input
                value={originCountry}
                onChange={(e) => setOriginCountry(e.target.value.toUpperCase().slice(0, 2))}
                className="w-16 px-2.5 py-1.5 border border-[#d6d5ce] rounded-lg font-mono font-bold text-center"
              />
            </div>
          </div>

          <textarea
            value={rawInput}
            onChange={(e) => {
              setRawInput(e.target.value);
              handleLoadText(e.target.value);
            }}
            placeholder='Paste GeoJSON FeatureCollection or KML here…'
            className="w-full h-44 font-mono text-xs p-3.5 border border-[#d6d5ce] rounded-xl bg-[#fafaf8] focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/30"
          />

          {errorMsg && (
            <p className="mt-3 text-sm text-rose-600 font-medium">{errorMsg}</p>
          )}

          {rows.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                onClick={handleAutoHealAll}
                className="inline-flex items-center gap-2 bg-[#0d1411] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-slate-800 transition"
              >
                <Wrench size={16} /> 1-Click Auto-Heal for TRACES NT
              </button>
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-2 bg-[#eaf2ee] text-[#0f4c3a] border border-[#cce0d6] px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#dcebe3] transition"
              >
                <DownloadSimple size={16} /> Download TRACES-Ready GeoJSON
              </button>
            </div>
          )}
        </div>

        {healedFixes.length > 0 && (
          <div className="bg-[#eaf2ee] border border-[#cce0d6] rounded-2xl p-4 mb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0f4c3a] mb-2">
              Fixes Applied
            </p>
            <ul className="space-y-1 text-sm text-[#0d1411]">
              {healedFixes.map((fix) => (
                <li key={fix} className="flex items-center gap-2">
                  <CheckCircle size={16} className="text-[#0f4c3a]" weight="fill" />
                  {fix}
                </li>
              ))}
            </ul>
          </div>
        )}

        {triage && (
          <div className="bg-white border border-[#e5e4de] rounded-2xl p-6 shadow-xs mb-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-[#0d1411]">
                  Readiness Triage (Green / Amber / Red)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Structural check only — never invents missing coordinates or replaces a deforestation/legal review.
                </p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                Regulatory Assessment: Not assessed
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#eaf2ee] border border-[#cce0d6] p-3.5">
                <div className="text-2xl font-extrabold font-mono text-[#0f4c3a]">{triage.green}</div>
                <div className="text-xs font-bold text-[#0f4c3a]">Green · Valid</div>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5">
                <div className="text-2xl font-extrabold font-mono text-amber-800">{triage.amber}</div>
                <div className="text-xs font-bold text-amber-800">Amber · Auto-Fixable</div>
              </div>
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5">
                <div className="text-2xl font-extrabold font-mono text-rose-800">{triage.red}</div>
                <div className="text-xs font-bold text-rose-800">Red · Needs Grower Data</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600">Coordinate Format</span>
                  <span className="font-mono font-bold">{triage.coordPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#efeee8] overflow-hidden">
                  <div className="h-full bg-[#0f4c3a] rounded-full" style={{ width: `${triage.coordPct}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600">Geometry Rule (&gt; 4 ha)</span>
                  <span className="font-mono font-bold">{triage.geomPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#efeee8] overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: `${triage.geomPct}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600">Area Field Present</span>
                  <span className="font-mono font-bold">{triage.areaPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#efeee8] overflow-hidden">
                  <div className="h-full bg-[#0d1411] rounded-full" style={{ width: `${triage.areaPct}%` }} />
                </div>
              </div>
            </div>

            {triage.red > 0 && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-rose-900 flex items-center gap-1.5">
                      <XCircle size={15} weight="fill" />
                      {triage.red} Red Plot(s) Cannot Be Auto-Fixed by Software
                    </p>
                    <p className="text-xs text-rose-800 mt-1">
                      Send affected suppliers a remote 1-tap WhatsApp voice-to-GPS capture link
                      (English, Kannada, Malayalam, Tamil, or Hindi). No raw coordinates are placed in this link.
                    </p>
                  </div>
                  <a
                    href={buildWhatsAppUrl(
                      `Hi NatureXpress, our free readiness check flagged ${triage.red} Red plot(s) out of ${triage.total} that need real supplier GPS re-capture. Please share a multilingual WhatsApp self-capture workflow demo.`,
                      'geojson_fixer_red_rescue'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 bg-[#0f4c3a] text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-[#0b3a2c] transition shrink-0"
                  >
                    <WhatsappLogo size={16} weight="fill" />
                    Rescue {triage.red} Red Plots via WhatsApp
                  </a>
                </div>
                <ul className="space-y-1 text-xs text-rose-900">
                  {triage.redPlots.slice(0, 6).map((rp) => (
                    <li key={rp.name}>
                      <strong>{rp.name}:</strong> {rp.reasons.join(' · ')}
                    </li>
                  ))}
                  {triage.redPlots.length > 6 && (
                    <li className="italic opacity-80">
                      + {triage.redPlots.length - 6} more Red plot(s) in the report below.
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        )}

        {auditReport && (
          <div className="bg-white border border-[#e5e4de] rounded-2xl p-6 shadow-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-[#e5e4de] mb-5">
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-500">Status</div>
                <div
                  className={`text-lg font-extrabold mt-0.5 ${
                    auditReport.valid ? 'text-[#0f4c3a]' : 'text-rose-600'
                  }`}
                >
                  {auditReport.valid ? 'TRACES Ready' : 'Needs Fix'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-500">Features</div>
                <div className="text-lg font-extrabold mt-0.5 tabular-nums">
                  {auditReport.featureCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-500">Vertices</div>
                <div className="text-lg font-extrabold mt-0.5 tabular-nums">
                  {auditReport.vertexCount.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-500">Payload Size</div>
                <div className="text-lg font-extrabold mt-0.5 tabular-nums">
                  {(auditReport.byteSize / 1024).toFixed(1)} KB
                </div>
              </div>
            </div>

            {overlapIssues.length > 0 && (
              <div className="mb-4 p-3.5 rounded-xl border bg-amber-50 border-amber-200 text-amber-900">
                <p className="text-xs font-bold uppercase tracking-wider mb-1">
                  Neighboring Plot Overlap Detected ({overlapIssues.length})
                </p>
                <ul className="text-xs space-y-1">
                  {overlapIssues.map((o, i) => (
                    <li key={`${o.indexA}-${o.indexB}-${i}`}>{o.message}</li>
                  ))}
                </ul>
              </div>
            )}

            {auditReport.issues.length === 0 ? (
              <div className="flex items-center gap-2 text-[#0f4c3a] font-semibold text-sm">
                <CheckCircle size={20} weight="fill" />
                Zero TRACES NT pre-flight errors or warnings detected.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {auditReport.issues.map((issue, idx) => (
                  <li
                    key={`${issue.code}-${idx}`}
                    className={`p-3 rounded-xl border text-sm flex items-start gap-2.5 ${
                      issue.severity === 'error'
                        ? 'bg-rose-50 border-rose-200 text-rose-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <WarningCircle size={18} className="shrink-0 mt-0.5" weight="fill" />
                    <div>
                      <span className="font-bold">
                        {issue.featureName} · {issue.code}
                      </span>
                      <p className="text-xs mt-0.5 opacity-90">{issue.message}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
