'use client';

import { useEffect, useRef, useState } from 'react';

export interface FarmerStatus {
  id: string;
  farmer_name: string;
  satellite_status: string;
  deforestation_detected: boolean;
  satellite_checked_at: string | null;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  village: string | null;
  district: string | null;
  state: string | null;
  crop_type: string | null;
  shipment_id: string;
}

interface FarmMapProps {
  farmers: FarmerStatus[];
  height?: number;
  selectedFarmerId?: string | null;
  onFarmerClick?: (farmer: FarmerStatus) => void;
}

const STATUS_COLORS: Record<string, { pin: string; ring: string; bg: string; text: string }> = {
  compliant: { pin: '#22c55e', ring: '#16a34a', bg: '#dcfce7', text: '#15803d' },
  risk:      { pin: '#f97316', ring: '#c2410c', bg: '#ffedd5', text: '#c2410c' },
  failed:    { pin: '#ef4444', ring: '#b91c1c', bg: '#fee2e2', text: '#b91c1c' },
  pending:   { pin: '#60a5fa', ring: '#1a56db', bg: '#dbeafe', text: '#1d4ed8' },
};

export default function FarmMap({
  farmers,
  height = 440,
  selectedFarmerId,
  onFarmerClick,
}: FarmMapProps) {
  const mapRef      = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<unknown>(null);
  const markersRef  = useRef<Record<string, unknown>>({});
  const [ready, setReady]       = useState(false);
  const [selected, setSelected] = useState<FarmerStatus | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || mapInstance.current) return;

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
      document.head.appendChild(link);
    }

    if (!document.getElementById('leaflet-js')) {
      const script = document.createElement('script');
      script.id = 'leaflet-js';
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
      script.async = true;
      script.onload = () => setReady(true);
      document.head.appendChild(script);
    } else {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready || !mapRef.current || mapInstance.current) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const L = (window as any).L;
    if (!L) return;

    const map = L.map(mapRef.current, {
      center: [20.5937, 78.9629],
      zoom: 5,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    mapInstance.current = map;
  }, [ready]);

  useEffect(() => {
    if (!ready || !mapInstance.current) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const L = (window as any).L;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const map = mapInstance.current as any;

    Object.values(markersRef.current).forEach((m) => (m as any).remove());
    markersRef.current = {};

    const valid = farmers.filter(
      (f) => f.gps_latitude && f.gps_longitude &&
        !isNaN(Number(f.gps_latitude)) && !isNaN(Number(f.gps_longitude))
    );
    if (valid.length === 0) return;

    const bounds: [number, number][] = [];

    valid.forEach((farmer) => {
      const lat = Number(farmer.gps_latitude);
      const lng = Number(farmer.gps_longitude);
      const cfg = STATUS_COLORS[farmer.satellite_status] ?? STATUS_COLORS.pending;
      const isSelected = farmer.id === selectedFarmerId;
      const sz = isSelected ? 38 : 30;

      const iconHtml = `
        <div style="position:relative;width:${sz}px;height:${sz}px;cursor:pointer">
          <div style="
            width:100%;height:100%;border-radius:50% 50% 50% 0;
            transform:rotate(-45deg);background:${cfg.pin};
            border:${isSelected ? '3px' : '2px'} solid ${cfg.ring};
            box-shadow:0 2px ${isSelected ? '12px' : '6px'} ${cfg.pin}80;
          "></div>
          <div style="
            position:absolute;top:50%;left:50%;
            transform:translate(-45%,-55%);
            width:${isSelected ? 13 : 9}px;height:${isSelected ? 13 : 9}px;
            background:#fff;border-radius:50%;
          "></div>
          ${farmer.satellite_status === 'pending' ? `
          <div style="
            position:absolute;inset:-4px;border-radius:50%;
            border:2px solid ${cfg.pin};opacity:0.4;
            animation:map-ping 1.6s ease-out infinite;
          "></div>` : ''}
        </div>`;

      const icon = L.divIcon({
        html: iconHtml,
        className: '',
        iconSize: [sz, sz],
        iconAnchor: [sz / 2, sz],
      });

      const loc = [farmer.village, farmer.district, farmer.state]
        .filter(Boolean).join(', ');
      const statusLabel =
        farmer.satellite_status === 'pending' ? 'Scanning…' :
        farmer.satellite_status.charAt(0).toUpperCase() +
        farmer.satellite_status.slice(1);

      const marker = L.marker([lat, lng], { icon })
        .addTo(map)
        .bindTooltip(`
          <div style="font-family:Inter,system-ui,sans-serif;min-width:150px">
            <div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:3px">
              ${farmer.farmer_name}
            </div>
            <div style="font-size:11px;color:#64748b;margin-bottom:5px">${loc || '—'}</div>
            <div style="display:flex;align-items:center;gap:5px;margin-bottom:2px">
              <span style="width:7px;height:7px;background:${cfg.pin};border-radius:50%;
                display:inline-block;flex-shrink:0"></span>
              <span style="font-size:11px;font-weight:600;color:${cfg.text}">
                ${statusLabel}
              </span>
            </div>
            <div style="font-size:10px;color:#94a3b8">
              ${farmer.land_area_hectares} ha · ${farmer.crop_type || 'Unknown'}
            </div>
          </div>`, {
          className: 'nx-tip',
          direction: 'top',
          offset: [0, -6],
        })
        .on('click', () => {
          setSelected(farmer);
          if (onFarmerClick) onFarmerClick(farmer);
        });

      markersRef.current[farmer.id] = marker;
      bounds.push([lat, lng]);
    });

    if (bounds.length > 0) {
      try {
        if (bounds.length === 1) {
          map.setView(bounds[0], 10);
        } else {
          map.fitBounds(bounds, { padding: [60, 60], maxZoom: 11 });
        }
      } catch { /* ignore */ }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, farmers, selectedFarmerId]);

  const validCount = farmers.filter(
    (f) => f.gps_latitude && f.gps_longitude
  ).length;

  return (
    <div style={{
      position: 'relative', borderRadius: 12,
      overflow: 'hidden', border: '1px solid #e4eaf4', background: '#f0f4ff',
    }}>
      <div ref={mapRef} style={{ height, width: '100%' }} />

      {/* Loading */}
      {!ready && (
        <div style={{
          position: 'absolute', inset: 0, background: '#f0f4ff',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 10,
        }}>
          <div style={{
            width: 36, height: 36,
            border: '3px solid #c7d7fd', borderTopColor: '#1a56db',
            borderRadius: '50%', animation: 'nx-spin .7s linear infinite',
          }} />
          <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Loading map…</p>
        </div>
      )}

      {/* Empty state */}
      {ready && validCount === 0 && (
        <div style={{
          position: 'absolute', inset: 0,
          background: 'rgba(240,244,255,0.92)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          <span style={{ fontSize: 40 }}>📍</span>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: 0 }}>
            No GPS coordinates yet
          </p>
          <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>
            Add farmers with GPS to see the map
          </p>
        </div>
      )}

      {/* Legend */}
      {ready && validCount > 0 && (
        <div style={{
          position: 'absolute', bottom: 14, left: 14,
          background: 'rgba(255,255,255,0.96)', borderRadius: 10,
          padding: '10px 12px',
          boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
          border: '1px solid #e4eaf4', zIndex: 1000,
        }}>
          <p style={{
            margin: '0 0 7px', fontSize: 10, fontWeight: 700,
            color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em',
          }}>Legend</p>
          {Object.entries(STATUS_COLORS).map(([key, cfg]) => {
            const count = farmers.filter(f => f.satellite_status === key).length;
            if (count === 0) return null;
            const labels: Record<string, string> = {
              compliant: 'Compliant', risk: 'At Risk',
              failed: 'Failed', pending: 'Scanning',
            };
            return (
              <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: cfg.pin, flexShrink: 0 }} />
                <span style={{ fontSize: 11, color: '#374151' }}>{labels[key]}</span>
                <span style={{ fontSize: 10, color: '#94a3b8' }}>({count})</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected popup */}
      {selected && (
        <div style={{
          position: 'absolute', top: 14, right: 14,
          background: 'rgba(255,255,255,0.97)', borderRadius: 12,
          padding: '14px 16px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.13)',
          border: '1px solid #e4eaf4', minWidth: 200, maxWidth: 240, zIndex: 1000,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
              {selected.farmer_name}
            </p>
            <button
              onClick={() => setSelected(null)}
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: 0, marginLeft: 8 }}>
              ×
            </button>
          </div>
          {(() => {
            const cfg = STATUS_COLORS[selected.satellite_status] ?? STATUS_COLORS.pending;
            const statusLabel =
              selected.satellite_status === 'pending' ? 'Scanning…' :
              selected.satellite_status.charAt(0).toUpperCase() +
              selected.satellite_status.slice(1);
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '5px 8px', background: cfg.bg, borderRadius: 7,
                }}>
                  <div style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.pin }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: cfg.text }}>{statusLabel}</span>
                  {selected.deforestation_detected && (
                    <span style={{ fontSize: 10, color: '#b91c1c', marginLeft: 2 }}>⚠ Deforestation</span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.6 }}>
                  <div>📍 {[selected.village, selected.district, selected.state].filter(Boolean).join(', ') || '—'}</div>
                  <div>🌱 {selected.land_area_hectares} ha · {selected.crop_type || '—'}</div>
                  <div style={{ fontFamily: 'monospace', fontSize: 10 }}>
                    {Number(selected.gps_latitude).toFixed(5)}°,{' '}
                    {Number(selected.gps_longitude).toFixed(5)}°
                  </div>
                  {selected.satellite_checked_at && (
                    <div>🛰️ {new Date(selected.satellite_checked_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      <style>{`
        .nx-tip {
          background: #fff !important;
          border: 1px solid #e4eaf4 !important;
          border-radius: 9px !important;
          box-shadow: 0 4px 16px rgba(0,0,0,0.1) !important;
          padding: 10px 12px !important;
        }
        .nx-tip.leaflet-tooltip-top::before { border-top-color: #e4eaf4 !important; }
        @keyframes map-ping {
          0%   { transform: scale(1); opacity: 0.6; }
          70%, 100% { transform: scale(2.4); opacity: 0; }
        }
        @keyframes nx-spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
