'use client';

import { useState, useMemo, useRef } from 'react';
import Papa from 'papaparse';
import {
  UploadSimple,
  MagicWand,
  Warning,
  CheckCircle,
  ClipboardText,
  FileXls,
  Trash,
  BookmarkSimple,
} from '@phosphor-icons/react';
import { SHARK_BRAND } from '@/lib/demoTenants/shark';
import { normalizeCoordinatePair, parseAreaToHectares } from '@/lib/eudrInputNormalizer';
import { parseIndianLandAreaToHectares } from '@/lib/indiaLandUnits';
import { detectFuzzyDuplicateFarmers } from '@/lib/farmerDedup';
import { parseGeoJSONText, parseKMLText } from '@/lib/geojsonUtils';
import { readSpreadsheetAsCsv, autoDetectFarmerColumns } from '@/lib/excelHelpers';

const P = SHARK_BRAND.primary;
const A = SHARK_BRAND.accent;

interface IntakeRow {
  id: string;
  farmerName: string;
  village: string;
  rawLat: string;
  rawLng: string;
  rawArea: string;
  crop: string;
  lat: number | null;
  lng: number | null;
  areaHa: number | null;
  heals: string[];
  error: string | null;
  hasPolygon?: boolean;
}

const MESSY_SAMPLE_PASTE = `farmer_name,village,lat,lng,area,crop
Ramesh Kumar Patidar,Sonkatch Dewas,76.342815,22.968421,12 bigha,Soybean (ProTerra)
Ramesh K. Patidar,Sonkatch Dewas,22.968490,76.342880,12 bigha,Soybean (ProTerra)
Arjun Singh Thakur,Mhow Indore,22°33'11.5"N,75°45'51.1"E,14.5 acres,Teak / Sheesham
K. Thomas,Pala Kottayam,9.712604,76.683118,45 guntha,Natural Rubber (ISNR)
H. Maheshwara,Madikeri Kodagu,12.424418,75.738219,7.2 ha,Shade Arabica Coffee`;

const SAVED_TEMPLATES = [
  { name: 'ProTerra Soy Excel (Dewas)', columns: 'farmer_name · khasra · lat · lng · bigha', lastUsed: '2 days ago' },
  { name: 'Rubber Board Smallholder CSV', columns: 'estate · village · latitude · longitude · acres', lastUsed: '5 days ago' },
  { name: 'West Africa Cocoa Co-op KML', columns: 'Polygon WGS 84 · coop_id · member_name', lastUsed: '1 week ago' },
];

function processRawRow(raw: {
  farmerName: string;
  village?: string;
  rawLat: string;
  rawLng: string;
  rawArea: string;
  crop?: string;
  hasPolygon?: boolean;
}, idx: number): IntakeRow {
  const heals: string[] = [];
  const coords = normalizeCoordinatePair(raw.rawLat, raw.rawLng);
  if (coords.swapped) heals.push('Swapped lat/lng fixed');
  if (coords.parsedFromDms) heals.push('DMS → decimal');

  let areaHa: number | null = null;
  const indian = parseIndianLandAreaToHectares(raw.rawArea);
  if (indian && indian.hectares > 0) {
    areaHa = indian.hectares;
    if (indian.sourceUnit !== 'ha') {
      heals.push(`${raw.rawArea} → ${indian.hectares.toFixed(2)} ha`);
    }
  } else {
    const parsed = parseAreaToHectares(raw.rawArea);
    if (parsed.hectares !== null && parsed.hectares > 0) {
      areaHa = parsed.hectares;
      if (parsed.autoConverted) {
        heals.push(`${raw.rawArea} → ${parsed.hectares.toFixed(2)} ha`);
      }
    }
  }

  return {
    id: `row-${idx}-${Date.now()}`,
    farmerName: raw.farmerName.trim() || `Unnamed Plot #${idx + 1}`,
    village: (raw.village || '').trim(),
    rawLat: raw.rawLat,
    rawLng: raw.rawLng,
    rawArea: raw.rawArea,
    crop: (raw.crop || '').trim(),
    lat: coords.latitude,
    lng: coords.longitude,
    areaHa,
    heals,
    error: coords.error || null,
    hasPolygon: raw.hasPolygon,
  };
}

function parseCsvIntoRows(csvText: string): IntakeRow[] {
  const parsed = Papa.parse<Record<string, string>>(csvText.trim(), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  const headers = (parsed.meta.fields ?? []).filter(Boolean);
  const auto = autoDetectFarmerColumns(headers);

  return (parsed.data ?? []).map((r, i) => {
    const get = (k: string, fallback: string[]) => {
      const col = auto[k];
      if (col && r[col] != null) return String(r[col]).trim();
      for (const fb of fallback) {
        const hit = headers.find((h) => h.toLowerCase().includes(fb));
        if (hit && r[hit] != null) return String(r[hit]).trim();
      }
      return '';
    };
    return processRawRow(
      {
        farmerName: get('farmer_name', ['farmer', 'name', 'estate', 'plot']),
        village: get('village', ['village', 'region', 'district']),
        rawLat: get('gps_latitude', ['lat']),
        rawLng: get('gps_longitude', ['lng', 'lon']),
        rawArea: get('land_area_hectares', ['area', 'ha', 'acre', 'bigha', 'guntha']),
        crop: get('crop_type', ['crop', 'commodity']),
      },
      i
    );
  });
}

export default function SharkImportPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pasteText, setPasteText] = useState('');
  const [rows, setRows] = useState<IntakeRow[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [templateSaved, setTemplateSaved] = useState(false);

  const duplicates = useMemo(() => {
    return detectFuzzyDuplicateFarmers(
      rows
        .filter((r) => r.lat !== null && r.lng !== null)
        .map((r) => ({
          id: r.id,
          farmer_name: r.farmerName,
          village: r.village,
          gps_latitude: r.lat,
          gps_longitude: r.lng,
        }))
    );
  }, [rows]);

  const healedCount = useMemo(() => rows.filter((r) => r.heals.length > 0).length, [rows]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const ext = file.name.toLowerCase().split('.').pop() || '';
    try {
      if (ext === 'csv') {
        const text = await file.text();
        const parsed = parseCsvIntoRows(text);
        setRows(parsed);
        setStatusMsg(`Parsed ${parsed.length} row(s) from ${file.name} in-browser (Zero-DB preview).`);
      } else if (ext === 'xlsx' || ext === 'xls') {
        const csv = await readSpreadsheetAsCsv(await file.arrayBuffer());
        const parsed = parseCsvIntoRows(csv);
        setRows(parsed);
        setStatusMsg(`Parsed ${parsed.length} row(s) from Excel ${file.name} in-browser.`);
      } else if (ext === 'geojson' || ext === 'json') {
        const text = await file.text();
        const features = parseGeoJSONText(text);
        const next: IntakeRow[] = features.map((f, i) =>
          processRawRow(
            {
              farmerName: f.name || `GeoJSON Plot #${i + 1}`,
              village: '',
              rawLat: String(f.lat ?? ''),
              rawLng: String(f.lng ?? ''),
              rawArea: String(f.areaHa ?? ''),
              crop: '',
              hasPolygon: f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon',
            },
            i
          )
        );
        setRows(next);
        setStatusMsg(`Parsed ${next.length} spatial feature(s) from ${file.name} in-browser.`);
      } else if (ext === 'kml') {
        const text = await file.text();
        const features = parseKMLText(text);
        const next: IntakeRow[] = features.map((f, i) =>
          processRawRow(
            {
              farmerName: f.name || `KML Plot #${i + 1}`,
              village: '',
              rawLat: String(f.lat ?? ''),
              rawLng: String(f.lng ?? ''),
              rawArea: String(f.areaHa ?? ''),
              crop: '',
              hasPolygon: f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon',
            },
            i
          )
        );
        setRows(next);
        setStatusMsg(`Parsed ${next.length} placemark(s) from KML ${file.name} in-browser.`);
      } else if (ext === 'zip') {
        const shpModule = await import('shpjs');
        const shpFn = (shpModule.default || shpModule) as (buf: ArrayBuffer) => Promise<unknown>;
        const buf = await file.arrayBuffer();
        const geo = await shpFn(buf);
        const features = parseGeoJSONText(JSON.stringify(Array.isArray(geo) ? geo[0] : geo));
        const next: IntakeRow[] = features.map((f, i) =>
          processRawRow(
            {
              farmerName: f.name || `Shapefile Plot #${i + 1}`,
              village: '',
              rawLat: String(f.lat ?? ''),
              rawLng: String(f.lng ?? ''),
              rawArea: String(f.areaHa ?? ''),
              crop: '',
              hasPolygon: f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon',
            },
            i
          )
        );
        setRows(next);
        setStatusMsg(`Parsed ${next.length} polygon(s) from Shapefile ${file.name} in-browser.`);
      } else {
        setErrorMsg(`Unsupported file type ".${ext}". Use .csv, .xlsx, .xls, .kml, .geojson, or zipped .zip Shapefile.`);
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Failed to parse file in-browser.');
    }
  }

  function handleSmartPaste(text: string) {
    setErrorMsg(null);
    const trimmed = text.trim();
    if (!trimmed) {
      setErrorMsg('Paste CSV rows or click "Load Messy Sample Rows" to test auto-healing.');
      return;
    }
    const parsed = parseCsvIntoRows(trimmed);
    setRows(parsed);
    setStatusMsg(`Smart Paste parsed ${parsed.length} row(s) with live auto-healing & fuzzy duplicate detection.`);
  }

  function loadMessyDemo() {
    setPasteText(MESSY_SAMPLE_PASTE);
    handleSmartPaste(MESSY_SAMPLE_PASTE);
  }

  return (
    <div style={{ padding: '24px clamp(16px, 3vw, 32px) 36px', maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: A, marginBottom: 4 }}>
            <MagicWand size={14} weight="duotone" />
            Real In-Browser Engine · Zero-DB Preview
          </div>
          <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 3vw, 26px)', fontWeight: 800, color: P, letterSpacing: '-0.02em' }}>
            Import &amp; Smart Intake Workbench
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: '#526273' }}>
            Bulk upload Excel/CSV, KML, GeoJSON &amp; Shapefiles—or paste messy supplier rows. Everything runs locally in your browser with zero DB writes.
          </p>
        </div>

        <button
          type="button"
          onClick={loadMessyDemo}
          style={{ padding: '9px 15px', borderRadius: 9, border: 'none', background: P, color: '#fff', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <MagicWand size={15} weight="duotone" />
          Load Messy Sample Rows
        </button>
      </div>

      {/* Capability Strip */}
      <div className="nx-grid-4">
        {[
          { label: 'File Formats', value: 'XLS · CSV · KML', sub: 'GeoJSON & zipped Shapefile (.zip)' },
          { label: 'Auto-Healing', value: 'DMS & Swap Fix', sub: 'Bigha / Guntha / Acres → ha' },
          { label: 'Duplicate Guard', value: 'Fuzzy Match', sub: 'Name + 250 m GPS proximity' },
          { label: 'Saved Templates', value: `${SAVED_TEMPLATES.length} ready`, sub: 'Repeat column mapping memory' },
        ].map((c) => (
          <div key={c.label} style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 13, padding: '13px 15px' }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{c.label}</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: P, marginTop: 3 }}>{c.value}</div>
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Upload + Smart Paste Grid */}
      <div className="nx-grid-2">
        {/* Bulk File Upload */}
        <div
          onClick={() => fileRef.current?.click()}
          style={{ background: '#fff', border: `2px dashed ${SHARK_BRAND.accentBorder}`, borderRadius: 16, padding: '26px 20px', textAlign: 'center', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls,.kml,.geojson,.json,.zip"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              void handleFile(f);
              e.currentTarget.value = '';
            }}
          />
          <span style={{ width: 52, height: 52, borderRadius: 14, background: SHARK_BRAND.accentTint, color: A, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UploadSimple size={28} weight="duotone" />
          </span>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 800, color: P }}>Drop Excel, CSV, KML, GeoJSON or Shapefile (.zip)</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>Processed locally in-browser via PapaParse, ExcelJS &amp; shpjs · nothing uploaded to DB.</div>
          </div>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: A, padding: '5px 12px', borderRadius: 99, background: SHARK_BRAND.accentTint }}>
            Browse File
          </span>
        </div>

        {/* Smart Paste Intake Card */}
        <div style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13.5, fontWeight: 800, color: P, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ClipboardText size={16} weight="duotone" color={A} />
              Smart Paste / Supplier Rows
            </span>
            <button type="button" onClick={loadMessyDemo} style={{ background: 'transparent', border: 'none', color: A, fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>
              Fill example
            </button>
          </div>
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={5}
            placeholder="Paste CSV rows (farmer_name, village, lat, lng, area, crop)..."
            style={{ width: '100%', borderRadius: 10, border: '1px solid #cbd5e1', padding: '9px 11px', fontSize: 11.5, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', background: '#f8fafc', color: '#0f172a', resize: 'vertical' }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleSmartPaste(pasteText)}
              style={{ padding: '7px 14px', borderRadius: 8, border: 'none', background: A, color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              Parse &amp; Auto-Heal
            </button>
            {rows.length > 0 && (
              <button
                type="button"
                onClick={() => { setRows([]); setStatusMsg(null); setErrorMsg(null); }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
              >
                <Trash size={13} /> Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {errorMsg && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '10px 14px', fontSize: 12.5, color: '#b91c1c' }}>
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div style={{ background: SHARK_BRAND.accentTint, border: `1px solid ${SHARK_BRAND.accentBorder}`, borderRadius: 12, padding: '10px 14px', fontSize: 12.5, color: P, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span><strong>{statusMsg}</strong> {healedCount > 0 ? `· ${healedCount} row(s) auto-healed.` : ''}</span>
          <button
            type="button"
            onClick={() => setTemplateSaved(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 7, border: `1px solid ${A}`, background: '#fff', color: A, fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
          >
            <BookmarkSimple size={12} weight="duotone" />
            {templateSaved ? 'Template Saved (Preview)' : 'Save Mapping Template'}
          </button>
        </div>
      )}

      {/* Fuzzy Duplicate Alert */}
      {duplicates.length > 0 && (
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 13, padding: '12px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 800, color: '#92400e', marginBottom: 4 }}>
            <Warning size={16} weight="duotone" />
            Fuzzy Duplicate Check Flagged {duplicates.length} Possible Match{duplicates.length !== 1 ? 'es' : ''}
          </div>
          {duplicates.map((d, i) => (
            <div key={i} style={{ fontSize: 12, color: '#78350f', marginTop: 2 }}>
              <strong>{d.primaryName}</strong> ↔ <strong>{d.duplicateName}</strong>
              {d.distanceMeters !== null ? ` (${d.distanceMeters} m apart)` : ''} — {d.reason}
            </div>
          ))}
        </div>
      )}

      {/* Parsed Results Table */}
      {rows.length > 0 && (
        <section style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ padding: '13px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 800, color: P }}>Auto-Healed Preview ({rows.length} rows)</h2>
            <span style={{ fontSize: 11, color: '#64748b' }}>Read-only preview · nothing saved to database</span>
          </div>
          <div className="nx-desktop-only" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: 11 }}>
                  <th style={{ padding: '10px 16px' }}>Farmer / Plot</th>
                  <th style={{ padding: '10px 12px' }}>Normalized WGS 84</th>
                  <th style={{ padding: '10px 12px' }}>Area (ha)</th>
                  <th style={{ padding: '10px 12px' }}>Auto-Heal Applied</th>
                  <th style={{ padding: '10px 16px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ fontWeight: 700, color: P }}>{r.farmerName}</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>{[r.village, r.crop].filter(Boolean).join(' · ') || '—'}</div>
                    </td>
                    <td style={{ padding: '10px 12px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 11, color: '#334155' }}>
                      {r.lat !== null && r.lng !== null ? `${r.lat.toFixed(6)}, ${r.lng.toFixed(6)}` : '—'}
                    </td>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: P, fontVariantNumeric: 'tabular-nums' }}>
                      {r.areaHa !== null ? `${r.areaHa.toFixed(2)} ha` : '—'}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      {r.heals.length > 0 ? (
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {r.heals.map((h) => (
                            <span key={h} style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: SHARK_BRAND.accentTint, color: A }}>{h}</span>
                          ))}
                        </div>
                      ) : (
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>Clean</span>
                      )}
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      {r.error ? (
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: '#b91c1c' }}>{r.error}</span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, fontWeight: 700, color: '#15803d' }}>
                          <CheckCircle size={13} weight="fill" /> Valid
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="nx-mobile-only" style={{ padding: 12 }}>
            {rows.map((r) => (
              <div key={r.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 12, marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 4 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, color: P }}>{r.farmerName}</div>
                  {r.error ? (
                    <span style={{ fontSize: 10, fontWeight: 700, color: '#b91c1c', flexShrink: 0 }}>{r.error}</span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10, fontWeight: 700, color: '#15803d', flexShrink: 0 }}>
                      <CheckCircle size={12} weight="fill" /> Valid
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>{[r.village, r.crop].filter(Boolean).join(' · ') || '—'}</div>
                <div style={{ fontSize: 11, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', color: '#334155', marginBottom: 6 }}>
                  {r.lat !== null && r.lng !== null ? `${r.lat.toFixed(6)}, ${r.lng.toFixed(6)}` : '—'} · <strong>{r.areaHa !== null ? `${r.areaHa.toFixed(2)} ha` : '—'}</strong>
                </div>
                {r.heals.length > 0 && (
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {r.heals.map((h) => (
                      <span key={h} style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: SHARK_BRAND.accentTint, color: A }}>{h}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Saved Column Mapping Templates */}
      <section style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, padding: '16px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13.5, fontWeight: 800, color: P, marginBottom: 10 }}>
          <FileXls size={16} weight="duotone" color={A} />
          Saved Column Mapping Templates (Sample)
        </div>
        <div className="nx-grid-3">
          {SAVED_TEMPLATES.map((t) => (
            <div key={t.name} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 11, padding: '11px 13px' }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: P }}>{t.name}</div>
              <div style={{ fontSize: 11, color: '#526273', marginTop: 3 }}>{t.columns}</div>
              <div style={{ fontSize: 10, color: '#64748b', marginTop: 5 }}>Last used {t.lastUsed}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
