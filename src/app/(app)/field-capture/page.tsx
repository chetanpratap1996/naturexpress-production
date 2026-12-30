'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  MapPin,
  WifiHigh,
  WifiSlash,
  Play,
  Square,
  Wrench,
  CloudArrowUp,
  CheckCircle,
  Warning,
  Trash,
  UploadSimple,
  DownloadSimple,
  X,
} from '@phosphor-icons/react';
import {
  autoHealGeometry,
  computeCentroid,
  computePolygonAreaHectares,
  parseGeoJSONText,
  parseKMLText,
  type EUDRGeometry,
} from '@/lib/geojsonUtils';
import {
  KISAN_LANGUAGES,
  downloadPlotCertificatePDF,
  hectaresToAcres,
  type KisanFarmerProfile,
  type KisanLanguage,
} from '@/lib/kisanPassportGenerator';
import { buildWhatsAppDeepLink, WHATSAPP_PRESETS } from '@/lib/whatsappDeepLink';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

interface QueuedPlot {
  id: string;
  farmerName: string;
  village: string;
  phone?: string;
  cropType?: string;
  preferredLanguage?: KisanLanguage;
  consentPrivacy?: boolean;
  geometry: EUDRGeometry;
  areaHa: number;
  fixesApplied: string[];
  capturedAt: string;
  synced: boolean;
}

const DB_NAME = 'naturexpress_field_pwa';
const STORE_NAME = 'offline_plots';

function openFieldDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readQueueFromDB(): Promise<QueuedPlot[]> {
  try {
    const db = await openFieldDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export default function FieldCapturePage() {
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [recording, setRecording] = useState(false);
  const [farmerName, setFarmerName] = useState('');
  const [village, setVillage] = useState('');
  const [phone, setPhone] = useState('');
  const [cropType, setCropType] = useState('Coffea arabica');
  const [preferredLanguage, setPreferredLanguage] = useState<KisanLanguage>('kn');
  const [consentPrivacy, setConsentPrivacy] = useState(false);
  const [points, setPoints] = useState<Array<[number, number]>>([]);
  const [accuracyM, setAccuracyM] = useState<number | null>(null);
  const [rejectedSpikes, setRejectedSpikes] = useState(0);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueuedPlot[]>([]);
  const [healInput, setHealInput] = useState('');
  const [healReport, setHealReport] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [shipments, setShipments] = useState<Array<{ id: string; shipment_name: string }>>([]);
  const [selectedShipmentId, setSelectedShipmentId] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [recentRewards, setRecentRewards] = useState<KisanFarmerProfile[]>([]);
  const watchIdRef = useRef<number | null>(null);

  const refreshQueue = useCallback(async () => {
    const items = await readQueueFromDB();
    setQueue(items);
  }, []);

  useEffect(() => {
    const onUp = () => setOnline(true);
    const onDown = () => setOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);

    let active = true;
    readQueueFromDB().then((items) => {
      if (active) setQueue(items);
    });

    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!active || !user) return;
      const { data } = await supabase
        .from('shipments')
        .select('id, shipment_name')
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(25);
      if (active && data && data.length > 0) {
        setShipments(data);
        setSelectedShipmentId(data[0].id);
      }
    }).catch(() => {});

    return () => {
      active = false;
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);

  async function saveToQueue(plot: QueuedPlot) {
    try {
      const db = await openFieldDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(plot);
      tx.oncomplete = () => refreshQueue();
    } catch {
      setQueue((prev) => [plot, ...prev]);
    }
  }

  async function removeFromQueue(id: string) {
    try {
      const db = await openFieldDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => refreshQueue();
    } catch {
      setQueue((prev) => prev.filter((p) => p.id !== id));
    }
  }

  async function syncQueueToShipment() {
    if (!online || !selectedShipmentId || queue.length === 0) return;
    setSyncing(true);
    setSyncStatus(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setSyncStatus({ type: 'error', text: 'Please sign in to sync plots.' });
        return;
      }
      const pending = queue.filter((q) => !q.synced);
      let syncedCount = 0;
      const insertedIds: string[] = [];
      const rewards: KisanFarmerProfile[] = [];
      for (const plot of pending) {
        const centroid = computeCentroid(plot.geometry);
        const kisanToken =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID().replace(/-/g, '').slice(0, 24)
            : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
        const { data: inserted, error } = await supabase
          .from('shipment_farmers')
          .insert({
            shipment_id: selectedShipmentId,
            user_id: user.id,
            farmer_name: plot.farmerName,
            village: plot.village,
            phone: plot.phone || null,
            crop_type: plot.cropType || null,
            preferred_language: plot.preferredLanguage || 'en',
            consent_data_privacy: plot.consentPrivacy ?? true,
            kisan_passport_token: kisanToken,
            eudr_tier: 'Standard',
            gps_latitude: centroid.lat,
            gps_longitude: centroid.lng,
            land_area_hectares: plot.areaHa,
            geometry_geojson: plot.geometry,
            geometry_type: plot.geometry.type,
            gps_verified: false, // Requires review/satellite check before verified status
            satellite_status: 'pending',
            deforestation_detected: false,
          })
          .select('id, farmer_name, village, phone, crop_type, preferred_language, kisan_passport_token, gps_latitude, gps_longitude, land_area_hectares, satellite_status, deforestation_detected, eudr_tier')
          .single();
        if (!error) {
          syncedCount++;
          if (inserted?.id) {
            insertedIds.push(inserted.id);
            rewards.push(inserted as KisanFarmerProfile);
          }
          await removeFromQueue(plot.id);
        }
      }
      if (rewards.length > 0) {
        setRecentRewards((prev) => [...rewards, ...prev].slice(0, 10));
      }

      if (insertedIds.length > 0) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          fetch('/api/satellite/verify', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ farmerIds: insertedIds }),
          }).catch(() => {});
        }
      }

      if (syncedCount === 0) {
        setSyncStatus({ type: 'error', text: 'Could not sync plots. Check your connection and try again.' });
      } else {
        setSyncStatus({ type: 'success', text: `Synced ${syncedCount} plot(s) to shipment and queued satellite verification.` });
      }
    } catch (err) {
      setSyncStatus({ type: 'error', text: err instanceof Error ? err.message : 'Sync failed.' });
    } finally {
      setSyncing(false);
    }
  }

  function startGpsWalk() {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by this browser/device.');
      return;
    }
    setPoints([]);
    setRejectedSpikes(0);
    setRecording(true);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const acc = pos.coords.accuracy;
        setAccuracyM(Math.round(acc));
        if (acc > 15) {
          setRejectedSpikes((c) => c + 1);
          return;
        }
        const pt: [number, number] = [
          Math.round(pos.coords.longitude * 1_000_000) / 1_000_000,
          Math.round(pos.coords.latitude * 1_000_000) / 1_000_000,
        ];
        setPoints((prev) => [...prev, pt]);
      },
      (err) => {
        setRecording(false);
        setGpsError(err.message || 'Location access denied or unavailable. Enable GPS and try again.');
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );
  }

  function cancelGpsWalk() {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setRecording(false);
    setPoints([]);
    setAccuracyM(null);
    setRejectedSpikes(0);
  }

  function stopAndQueueWalk() {
    if (points.length < 3) {
      setGpsError('Walk at least 3 boundary vertices before saving a polygon.');
      return;
    }
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setRecording(false);
    setGpsError(null);

    const healed = autoHealGeometry({ type: 'Polygon', coordinates: [points] });
    const hasManualWarning = healed.fixesApplied.some((f) => f.toLowerCase().includes('manual boundary review'));
    const plot: QueuedPlot = {
      id: `plot-${Date.now()}`,
      farmerName: farmerName.trim() || `Field Plot ${queue.length + 1}`,
      village: village.trim() || 'Offline Capture',
      phone: phone.trim() || undefined,
      cropType: cropType.trim() || undefined,
      preferredLanguage,
      consentPrivacy,
      geometry: healed.geometry,
      areaHa: healed.areaHa,
      fixesApplied: healed.fixesApplied,
      capturedAt: new Date().toISOString(),
      synced: false,
    };
    saveToQueue(plot);
    setPoints([]);
    setFarmerName('');
    setVillage('');
    setPhone('');
    if (hasManualWarning) {
      toast.warning(`Saved "${plot.farmerName}" — self-intersection detected. Re-walk or correct boundary before EU submission.`);
    } else {
      toast.success(`Saved "${plot.farmerName}" (${hectaresToAcres(plot.areaHa).toFixed(2)} Acres / ${plot.areaHa.toFixed(2)} ha) to offline queue`);
    }
  }

  function handleHealFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setHealInput(String(reader.result || ''));
      setHealReport(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function runOneClickGeoHealer() {
    setHealReport(null);
    try {
      const trimmed = healInput.trim();
      const features =
        trimmed.startsWith('<') ? parseKMLText(trimmed) : parseGeoJSONText(trimmed);

      if (features.length === 0) {
        setHealReport({ type: 'error', text: 'No valid Polygon or Point features detected.' });
        return;
      }

      let totalFixes = 0;
      features.forEach((f, idx) => {
        const healed = autoHealGeometry(f.geometry);
        totalFixes += healed.fixesApplied.length;
        saveToQueue({
          id: `healed-${Date.now()}-${idx}`,
          farmerName: f.name || `Healed Plot ${idx + 1}`,
          village: '1-Click Geo-Healer',
          geometry: healed.geometry,
          areaHa: healed.areaHa,
          fixesApplied: healed.fixesApplied,
          capturedAt: new Date().toISOString(),
          synced: false,
        });
      });

      setHealReport({
        type: 'success',
        text: `Cleaned ${features.length} plot(s) with ${totalFixes} automatic topology/projection fix(es) and queued for sync.`,
      });
      setHealInput('');
    } catch (err) {
      setHealReport({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to parse spatial input.',
      });
    }
  }

  function exportQueueGeoJSON() {
    if (queue.length === 0) return;
    const fc = {
      type: 'FeatureCollection',
      features: queue.map((q) => ({
        type: 'Feature',
        properties: {
          name: q.farmerName,
          village: q.village,
          area_ha: q.areaHa,
          captured_at: q.capturedAt,
        },
        geometry: q.geometry,
      })),
    };
    const blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `field-capture-${new Date().toISOString().slice(0, 10)}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const liveAreaHa = points.length >= 3 ? computePolygonAreaHectares([...points, points[0]]) : 0;

  return (
    <div className="min-h-screen bg-[#f7f7f4]">
      <div className="max-w-5xl mx-auto p-3 sm:p-6 space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Field Capture (Field Officer App)
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              For your field team: walk farm boundaries offline on mobile (Install via Add to Home Screen) and sync to a shipment.
            </p>
          </div>
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
              online ? 'bg-[#eaf2ee] text-[#0f4c3a] border border-[#cce0d6]' : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
          >
            {online ? <WifiHigh size={16} weight="duotone" /> : <WifiSlash size={16} weight="duotone" />}
            {online ? 'Online — Ready to Sync' : 'Offline Mode (IndexedDB Active)'}
          </div>
        </div>

        <div className="bg-[#eaf2ee] border border-[#cce0d6] rounded-xl px-4 py-3 text-xs text-[#0f4c3a] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Who uses this?</strong> Your logged-in field officers install this PWA on mobile. For external farmers or aggregators without a login, share your{' '}
            <a href="/supplier-portal" className="underline font-bold">Supplier Portal</a> link instead.
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* GPS Walk Recorder */}
          <div className="bg-white rounded-2xl border border-[#e5e4de] p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <MapPin size={20} weight="duotone" className="text-[#0f4c3a]" />
                GPS-Walk Polygon Recorder (HDOP Gated)
              </div>
              {recording && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" /> Recording
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Farmer / Estate Name"
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                className="px-3 py-2 border border-[#e5e4de] rounded-xl text-sm focus:outline-none focus:border-[#0f4c3a]"
              />
              <input
                type="text"
                placeholder="Village / Taluk"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="px-3 py-2 border border-[#e5e4de] rounded-xl text-sm focus:outline-none focus:border-[#0f4c3a]"
              />
              <input
                type="tel"
                placeholder="WhatsApp (+91...)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="px-3 py-2 border border-[#e5e4de] rounded-xl text-sm focus:outline-none focus:border-[#0f4c3a]"
              />
              <input
                type="text"
                placeholder="Crop (e.g. Robusta Coffee)"
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                className="px-3 py-2 border border-[#e5e4de] rounded-xl text-sm focus:outline-none focus:border-[#0f4c3a]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f7f7f4] border border-[#e5e4de] rounded-xl px-3 py-2">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentPrivacy}
                  onChange={(e) => setConsentPrivacy(e.target.checked)}
                  className="accent-[#0f4c3a] w-3.5 h-3.5"
                />
                <span>Farmer consent: used only for EUDR buyer proof &amp; farm records (never tax)</span>
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as KisanLanguage)}
                className="px-2.5 py-1 border border-[#e5e4de] rounded-lg text-xs bg-white text-slate-700"
                title="Farmer Preferred Language"
              >
                {KISAN_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.localTag}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-[#fafaf8] border border-[#e5e4de] rounded-xl p-3 text-xs text-slate-700 grid grid-cols-3 gap-2">
              <div>
                <span className="text-slate-500 block">Vertices</span>
                <span className="font-bold text-sm tabular-nums">{points.length}</span>
              </div>
              <div>
                <span className="text-slate-500 block">GPS Accuracy</span>
                <span className="font-bold text-sm tabular-nums">{accuracyM !== null ? `${accuracyM} m` : '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Est. Area</span>
                <span className="font-bold text-sm tabular-nums">
                  {hectaresToAcres(liveAreaHa).toFixed(2)} Ac <span className="text-xs font-normal text-slate-500">({liveAreaHa.toFixed(2)} ha)</span>
                </span>
              </div>
            </div>

            {points.length >= 2 && (() => {
              const xs = points.map(p => p[0]);
              const ys = points.map(p => p[1]);
              const minX = Math.min(...xs), maxX = Math.max(...xs);
              const minY = Math.min(...ys), maxY = Math.max(...ys);
              const spanX = Math.max(maxX - minX, 0.00001);
              const spanY = Math.max(maxY - minY, 0.00001);
              const svgPts = points.map(([x, y]) => {
                const px = 12 + ((x - minX) / spanX) * 196;
                const py = 88 - ((y - minY) / spanY) * 76;
                return `${px.toFixed(1)},${py.toFixed(1)}`;
              }).join(' ');
              return (
                <div className="bg-slate-900 rounded-xl p-2 flex items-center justify-between gap-3">
                  <svg viewBox="0 0 220 100" className="w-full h-24">
                    <polygon
                      points={svgPts}
                      fill="rgba(16,185,129,0.22)"
                      stroke="#10b981"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              );
            })()}

            {gpsError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5 font-medium">
                {gpsError}
              </p>
            )}

            {rejectedSpikes > 0 && (
              <p className="text-xs text-amber-700 flex items-center gap-1.5">
                <Warning size={16} weight="duotone" />
                Filtered {rejectedSpikes} inaccurate GPS spike(s) (&gt;15 m accuracy).
              </p>
            )}

            <div className="flex gap-2.5">
              {!recording ? (
                <button
                  onClick={startGpsWalk}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white font-bold py-2.5 px-4 rounded-xl text-sm transition-colors"
                >
                  <Play size={16} weight="duotone" /> Start GPS Walk
                </button>
              ) : (
                <>
                  <button
                    onClick={stopAndQueueWalk}
                    disabled={points.length < 3}
                    title={points.length < 3 ? 'Need at least 3 vertices' : 'Save polygon offline'}
                    className="flex-1 inline-flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition-colors"
                  >
                    <Square size={16} weight="duotone" /> Finish &amp; Save ({points.length}/3+)
                  </button>
                  <button
                    onClick={cancelGpsWalk}
                    title="Cancel walk"
                    className="px-3 py-2.5 border border-[#e5e4de] rounded-xl text-slate-600 hover:bg-slate-100"
                  >
                    <X size={16} weight="bold" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* 1-Click Geo-Healer */}
          <div className="bg-white rounded-2xl border border-[#e5e4de] p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <Wrench size={20} weight="duotone" className="text-[#0f4c3a]" />
                1-Click Geo-Healer
              </div>
              <label className="text-xs font-bold text-[#0f4c3a] hover:underline cursor-pointer inline-flex items-center gap-1">
                <UploadSimple size={14} weight="duotone" /> Upload KML/GeoJSON
                <input type="file" accept=".geojson,.json,.kml" onChange={handleHealFileUpload} className="hidden" />
              </label>
            </div>
            <textarea
              rows={5}
              value={healInput}
              onChange={(e) => setHealInput(e.target.value)}
              placeholder="Paste raw GeoJSON or KML (even with swapped [lat, lng], UTM coords, unclosed rings, or bow-tie self-intersections)..."
              className="w-full p-3 border border-[#e5e4de] bg-[#fafaf8] rounded-xl text-xs font-mono focus:outline-none focus:border-[#0f4c3a]"
            />
            <button
              onClick={runOneClickGeoHealer}
              disabled={!healInput.trim()}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#0f4c3a] hover:bg-[#0b3b2d] disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition-colors"
            >
              <Wrench size={16} weight="duotone" /> Auto-Heal &amp; Queue Plot
            </button>
            {healReport && (
              <p className={`text-xs rounded-xl p-2.5 border font-medium ${
                healReport.type === 'success'
                  ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                  : 'text-red-700 bg-red-50 border-red-200'
              }`}>
                {healReport.text}
              </p>
            )}
          </div>
        </div>

        {/* Offline Queue */}
        <div className="bg-white rounded-2xl border border-[#e5e4de] p-5 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <CloudArrowUp size={20} weight="duotone" className="text-[#0f4c3a]" />
              Offline Field Queue ({queue.length})
            </h2>
            <div className="flex items-center gap-2 flex-wrap">
              {queue.length > 0 && (
                <button
                  type="button"
                  onClick={exportQueueGeoJSON}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#e5e4de] bg-[#fafaf8] text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-100"
                >
                  <DownloadSimple size={14} weight="duotone" /> Export GeoJSON
                </button>
              )}
              {queue.length > 0 && shipments.length > 0 && (
                <>
                  <select
                    value={selectedShipmentId}
                    onChange={(e) => setSelectedShipmentId(e.target.value)}
                    className="px-3 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
                  >
                    {shipments.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shipment_name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={syncQueueToShipment}
                    disabled={!online || syncing}
                    className="bg-[#0f4c3a] hover:bg-[#0b3b2d] disabled:opacity-50 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg"
                  >
                    {syncing ? 'Syncing...' : 'Sync to Shipment'}
                  </button>
                </>
              )}
              {queue.length > 0 && shipments.length === 0 && (
                <span className="text-xs text-slate-500">Create a shipment or come online to sync</span>
              )}
            </div>
          </div>
          {syncStatus && (
            <p className={`text-xs rounded-xl p-2.5 border font-medium ${
              syncStatus.type === 'success'
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                : 'text-red-700 bg-red-50 border-red-200'
            }`}>
              {syncStatus.text}
            </p>
          )}

          {queue.length === 0 ? (
            <p className="text-sm text-slate-500">No plots queued locally yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {queue.map((q) => (
                <div key={q.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                      <CheckCircle size={16} weight="duotone" className="text-emerald-600" />
                      {q.farmerName} — <span className="tabular-nums">{hectaresToAcres(q.areaHa).toFixed(2)} Ac ({q.areaHa.toFixed(2)} ha)</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {q.village}{q.cropType ? ` • ${q.cropType}` : ''}{q.phone ? ` • ${q.phone}` : ''} • {q.geometry.type} • {q.fixesApplied.length > 0 ? q.fixesApplied.join(', ') : 'RFC 7946 Clean'}
                    </div>
                  </div>
                  <button
                    onClick={() => removeFromQueue(q.id)}
                    className="text-slate-400 hover:text-rose-600 p-1.5"
                    title="Remove from local queue"
                  >
                    <Trash size={16} weight="duotone" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Step 1 Instant Farmer Reward Panel */}
        {recentRewards.length > 0 && (
          <div className="bg-[#eaf2ee] rounded-2xl border border-[#cce0d6] p-5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-[#0f4c3a] text-sm">
                Instant Farmer Reward — Share Proof Before Leaving Farm
              </h2>
              <span className="text-xs font-semibold text-[#0f4c3a]">
                {recentRewards.length} synced
              </span>
            </div>
            <div className="divide-y divide-[#cce0d6]/60 bg-white rounded-xl border border-[#cce0d6] px-4">
              {recentRewards.map((rf) => {
                const kisanUrl =
                  typeof window !== 'undefined' && rf.kisan_passport_token
                    ? `${window.location.origin}/kisan/${rf.kisan_passport_token}`
                    : '';
                const waText = WHATSAPP_PRESETS.kisan_passport.buildMessage({
                  recipientName: rf.farmer_name,
                  passportToken: rf.kisan_passport_token || '',
                });
                const waUrl = buildWhatsAppDeepLink({ phone: rf.phone, text: waText });
                return (
                  <div key={rf.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-slate-900">{rf.farmer_name}</p>
                      <p className="text-xs text-slate-500">
                        {rf.village || 'India'} • {hectaresToAcres(rf.land_area_hectares).toFixed(2)} Acres ({rf.land_area_hectares.toFixed(2)} ha)
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() =>
                          downloadPlotCertificatePDF(
                            rf,
                            (rf.preferred_language as KisanLanguage) || 'en',
                            kisanUrl
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white text-xs font-bold rounded-lg"
                      >
                        <DownloadSimple size={14} weight="duotone" /> Plot Certificate PDF
                      </button>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg"
                      >
                        Send Kisan Card on WhatsApp
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
