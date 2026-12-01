'use client';

import React, { useState } from 'react';
import { EUDR_ANNEX_I_HS_CODES } from '@/lib/eudrCatalog';
import { detectDuplicatePlots, parseGeoJSONText, parseKMLText, type EUDRGeometry } from '@/lib/geojsonUtils';
import { runPortBlockSimulation, type PortSimulationReport } from '@/lib/eudrVerificationEngine';
import { ShieldCheck, AlertTriangle, Upload, CheckCircle2, XCircle } from 'lucide-react';

export default function PrePurchaseScreenerPage() {
  const [hsCode, setHsCode] = useState('0901.11');
  const [netMassKg, setNetMassKg] = useState('20000');
  const [rawInput, setRawInput] = useState('');
  const [report, setReport] = useState<PortSimulationReport | null>(null);
  const [duplicates, setDuplicates] = useState<string[]>([]);
  const [plotCount, setPlotCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawInput(String(reader.result || ''));
      setError(null);
    };
    reader.readAsText(file);
  }

  function runScreener() {
    setError(null);
    setReport(null);
    setDuplicates([]);
    try {
      const trimmed = rawInput.trim();
      if (!trimmed) {
        setError('Paste or upload an aggregator GeoJSON or KML file first.');
        return;
      }
      const features = trimmed.startsWith('<') ? parseKMLText(trimmed) : parseGeoJSONText(trimmed);
      if (features.length === 0) {
        setError('No valid plots found in the uploaded GeoJSON/KML.');
        return;
      }

      const plots = features.map((f, idx) => ({
        id: `pre-${idx}`,
        farmer_name: f.name,
        gps_latitude: f.lat,
        gps_longitude: f.lng,
        land_area_hectares: f.areaHa,
        geometry_geojson: f.geometry as EUDRGeometry,
        satellite_status: 'compliant', // Geometry & capacity pre-screen; full Sentinel check runs on import
        deforestation_detected: false,
      }));

      setPlotCount(plots.length);
      setDuplicates(detectDuplicatePlots(plots));
      const sim = runPortBlockSimulation({
        originCountry: 'IN',
        hsCode,
        netMassKg: parseFloat(netMassKg) || 0,
        plots,
        legalityDocsCount: 1,
      });
      setReport(sim);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse spatial file');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 font-sans">
      <header className="bg-white border-b border-slate-200 py-4 px-6 sticky top-0 z-30 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">&ldquo;Before-I-Pay&rdquo; Pre-Purchase Screener</h1>
              <p className="text-xs text-slate-500">
                Screen an aggregator&rsquo;s GeoJSON/KML lot for geometry, duplicates &amp; mass-balance BEFORE paying an advance
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Commodity HS Code</label>
              <select
                value={hsCode}
                onChange={(e) => setHsCode(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white"
              >
                {EUDR_ANNEX_I_HS_CODES.map((h) => (
                  <option key={h.code} value={h.code}>{h.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Offered Lot Weight (kg)</label>
              <input
                type="number"
                value={netMassKg}
                onChange={(e) => setNetMassKg(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-600 uppercase">Aggregator GeoJSON or KML File</label>
              <label className="text-xs font-bold text-blue-600 hover:underline cursor-pointer flex items-center gap-1">
                <Upload size={14} /> Upload .geojson / .kml
                <input type="file" accept=".geojson,.json,.kml" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
            <textarea
              rows={6}
              placeholder="Paste GeoJSON FeatureCollection or KML from middleman / curing works..."
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-mono bg-slate-50"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
              {error}
            </div>
          )}

          <button
            onClick={runScreener}
            className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-black"
          >
            Run Pre-Purchase EUDR Check →
          </button>
        </div>

        {report && (
          <div className={`bg-white border-2 rounded-2xl p-6 shadow-sm space-y-4 ${report.readyForPort && duplicates.length === 0 ? 'border-emerald-300' : 'border-amber-300'}`}>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  {report.readyForPort && duplicates.length === 0 ? (
                    <><CheckCircle2 className="text-emerald-600" /> SAFE TO PROCEED ({plotCount} plots screened)</>
                  ) : (
                    <><AlertTriangle className="text-amber-600" /> HOLD ADVANCE — FIX GAPS FIRST ({plotCount} plots)</>
                  )}
                </h2>
                <p className="text-xs text-slate-500">
                  Verified Capacity Ceiling: {report.massBalance.verifiedCapacityKg.toLocaleString()} kg vs Offered: {report.massBalance.declaredNetMassKg.toLocaleString()} kg
                </p>
              </div>
              <span className="text-sm font-black px-3 py-1 rounded-full bg-slate-100 text-slate-800">
                Score: {report.score}%
              </span>
            </div>

            {duplicates.length > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1">
                <p className="font-bold">Duplicate / Overlapping Coordinates Detected ({duplicates.length}):</p>
                {duplicates.slice(0, 5).map((d, i) => <p key={i}>• {d}</p>)}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.gates.map((g) => (
                <div key={g.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 mb-1">
                    {g.passed ? <CheckCircle2 size={14} className="text-emerald-600" /> : <XCircle size={14} className="text-red-600" />}
                    {g.label}
                  </div>
                  <p className="text-xs text-slate-600">{g.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
