'use client';

import { useEffect, useRef, useState } from 'react';
export interface FarmerStatus {
  id: string; farmer_name: string; satellite_status: string;
  deforestation_detected: boolean; satellite_checked_at: string | null;
  gps_latitude: number; gps_longitude: number; land_area_hectares: number;
  village: string | null; district: string | null; state: string | null;
  crop_type: string | null; shipment_id: string;
}

interface FarmMapProps {
  farmers: FarmerStatus[];
  height?: number;
  selectedFarmerId?: string | null;
  onFarmerClick?: (farmer: FarmerStatus) => void;
}

const STATUS_COLORS = {
  compliant: { pin: '#22c55e', ring: '#16a34a', bg: '#dcfce7', text: '#15803d' },
  risk:      { pin: '#f97316', ring: '#c2410c', bg: '#ffedd5', text: '#c2410c' },
  failed:    { pin: '#ef4444', ring: '#b91c1c', bg: '#fee2e2', text: '#b91c1c' },
  pending:   { pin: '#60a5fa', ring: '#1a56db', bg: '#dbeafe', text: '#1d4ed8' },
};

export default function FarmMap({ farmers, height = 440, selectedFarmerId, onFarmerClick }: FarmMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<unknown>(null);
  const markersRef = useRef<Record<string, unknown>>({});
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<FarmerStatus | null>(null);

  // Load Leaflet dynamically (avoids SSR issues)
  useEffect(() => {
    if (typeof window === 'undefined' || mapInstance.current) return;

    // Inject Leaflet CSS
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
      document.head.appendChild(link);
    }

    // Load Leaflet JS
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
    script.async = true;
    script.onload = () => setReady(true);
    document.head.appendChild(script);

    return () => {};
  }, []);

  // Initialise map once Leaflet is loaded
  useEffect(() => {
    if (!ready || !mapRef.current || mapInstance.current) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const L = (window as any).L;
    if (!L) return;

    const map = L.map(mapRef.current, {
      center: [20.5937, 78.9629], // India centre
      zoom: 5,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    // Subtle attribution
    L.control.attribution({ position: 'bottomright', prefix: '© OpenStreetMap' }).addTo(map);

    mapInstance.current = map;
  }, [ready]);

  // Update markers when farmers change
  useEffect(() => {
    if (!ready || !mapInstance.current) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const L = (window as any).L;
    const map = mapInstance.current as any;

    // Remove old markers
    Object.values(markersRef.current).forEach((m: any) => m.remove());
    markersRef.current = {};

    if (farmers.length === 0) return;

    const validFarmers = farmers.filter(f => f.gps_latitude && f.gps_longitude);
    if (validFarmers.length === 0) return;

    const bounds: [number, number][] = [];

    validFarmers.forEach(farmer => {
      const lat = Number(farmer.gps_latitude);
      const lng = Number(farmer.gps_longitude);
      if (isNaN(lat) || isNaN(lng)) return;

      const cfg = STATUS_COLORS[farmer.satellite_status as keyof typeof STATUS_COLORS] ?? STATUS_COLORS.pending;
      const isSelected = farmer.id === selectedFarmerId;

      // Custom SVG pin
      const iconHtml = `
        <div style="position:relative;width:${isSelected ? 40 : 32}px;height:${isSelected ? 40 : 32}px;cursor:pointer">
          <div style="
            width:100%;height:100%;border-radius:50% 50% 50% 0;
            transform:rotate(-45deg);
            background:${cfg.pin};
            border:${isSelected ? '3px' : '2px'} solid ${cfg.ring};
            box-shadow:0 2px ${isSelected ? '12px' : '6px'} ${cfg.pin}60;
            transition:all 0.2s;
          "></div>
          <div style="
            position:absolute;top:50%;left:50%;
            transform:translate(-45%,-55%);
            width:${isSelected ? 14 : 10}px;height:${isSelected ? 14 : 10}px;
            background:#fff;border-radius:50%;
          "></div>
          ${farmer.satellite_status === 'pending' ? `
          <div style="
            position:absolute;inset:0;border-radius:50%;
            border:2px solid ${cfg.pin};opacity:0.5;
            animation:map-ping 1.5s ease-out infinite;
          "></div>` : ''}
        </div>
      `;

      const icon = L.divIcon({
        html: iconHtml,
        className: '',
        iconSize: [isSelected ? 40 : 32, isSelected ? 40 : 32],
        iconAnchor: [isSelected ? 20 : 16, isSelected ? 40 : 32],
      });

      const marker = L.marker([lat, lng], { icon })
        .addTo(map)
        .on('click', () => {
          setSelected(farmer);
          if (onFarmerClick) onFarmerClick(farmer);
        });

      // Tooltip on hover
      marker.bindTooltip(`
        <div style="font-family:Inter,sans-serif;min-width:160px">
          <div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:3px">${farmer.farmer_name}</div>
          <div style="font-size:11px;color:#64748b">${[farmer.village, farmer.district, farmer.state].filter(Boolean).join(', ')}</div>
          <div style="margin-top:5px;display:flex;align-items:center;gap:5px">
            <span style="width:7px;height:7px;background:${cfg.pin};border-radius:50%;display:inline-block"></span>
            <span style="font-size:11px;font-weight:600;color:${cfg.text}">${cfg.text === STATUS_COLORS.pending.text ? 'Scanning…' : farmer.satellite_status.charAt(0).toUpperCase() + farmer.satellite_status.slice(1)}</span>
          </div>
          <div style="font-size:10px;color:#94a3b8;margin-top:2px">${farmer.land_area_hectares} ha · ${farmer.crop_type || 'Unknown crop'}</div>
        </div>
      `, { className: 'nx-map-tooltip', direction: 'top', offset: [0, -8] });

      markersRef.current[farmer.id] = marker;
      bounds.push([lat, lng]);
    });

    if (bounds.length > 0) {
      try {
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 12 });
      } catch { /* ignore */ }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, farmers, selectedFarmerId]);

  const validFarmers = farmers.filter(f => f.gps_latitude && f.gps_longitude);

  return (
    <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid #e4eaf4', background: '#f0f4ff' }}>
      {/* Map container */}
      <div ref={mapRef} style={{ height, width: '100%' }} />

      {/* Loading overlay */}
      {!ready && (
        <div style={{ position: 'absolute', inset: 0, background: '#f0f4ff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
          <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Loading map…</p>
        </div>
      )}

      {/* Empty state overlay */}
      {ready && validFarmers.length === 0 && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(240,244,255,0.9)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <span style={{ fontSize: 40 }}>📍</span>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: 0 }}>No GPS coordinates yet</p>
          <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>Add farmers with GPS coordinates to see the map</p>
        </div>
      )}

      {/* Legend */}
      {ready && validFarmers.length > 0 && (
        <div style={{ position: 'absolute', bottom: 14, left: 14, background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(6px)', borderRadius: 10, padding: '10px 12px', boxShadow: '0 2px 12px rgba(0,0,0,0.12)', border: '1px solid #e4eaf4' }}>
          <p style={{ margin: '0 0 7px', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Legend</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {Object.entries(STATUS_COLORS).map(([key, cfg]) => {
              const count = farmers.filter(f => f.satellite_status === key).length;
              if (count === 0) return null;
              const labels: Record<string, string> = { compliant: 'Compliant', risk: 'At Risk', failed: 'Failed', pending: 'Scanning' };
              return (
                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: cfg.pin, flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: '#374151' }}>{labels[key]}</span>
                  <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 2 }}>({count})</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected farmer popup */}
      {selected && (
        <div style={{ position: 'absolute', top: 14, right: 14, background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(8px)', borderRadius: 12, padding: '14px 16px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', border: '1px solid #e4eaf4', minWidth: 200, maxWidth: 240 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{selected.farmer_name}</p>
            <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', fontSize: 16, lineHeight: 1, padding: 0, marginLeft: 8 }}>×</button>
          </div>
          {(() => {
            const cfg = STATUS_COLORS[selected.satellite_status as keyof typeof STATUS_COLORS] ?? STATUS_COLORS.pending;
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 8px', background: cfg.bg, borderRadius: 7 }}>
                  <div style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.pin }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: cfg.text }}>
                    {selected.satellite_status === 'pending' ? 'Scanning…' : selected.satellite_status.charAt(0).toUpperCase() + selected.satellite_status.slice(1)}
                  </span>
                  {selected.deforestation_detected && <span style={{ fontSize: 10, color: '#b91c1c' }}>⚠ Deforestation</span>}
                </div>
                <div style={{ fontSize: 11, color: '#64748b', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span>📍 {[selected.village, selected.district, selected.state].filter(Boolean).join(', ')}</span>
                  <span>🌱 {selected.land_area_hectares} ha · {selected.crop_type || 'Unknown'}</span>
                  <span style={{ fontFamily: 'monospace', fontSize: 10 }}>
                    {Number(selected.gps_latitude).toFixed(4)}°N, {Number(selected.gps_longitude).toFixed(4)}°E
                  </span>
                  {selected.satellite_checked_at && (
                    <span>🛰️ Checked {new Date(selected.satellite_checked_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      <style>{`
        .nx-map-tooltip .leaflet-tooltip {
          background: #fff;
          border: 1px solid #e4eaf4;
          border-radius: 9px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.12);
          padding: 10px 12px;
        }
        .nx-map-tooltip .leaflet-tooltip-top::before {
          border-top-color: #e4eaf4;
        }
        @keyframes map-ping {
          0%   { transform: scale(1); opacity: 0.6; }
          70%  { transform: scale(2.2); opacity: 0; }
          100% { transform: scale(2.2); opacity: 0; }
        }
        @keyframes nx-spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
