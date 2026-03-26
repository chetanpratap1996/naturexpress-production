'use client';

import { useEffect, useRef } from 'react';

// ─── Types — must exactly match Farmer interface in farmers/page.tsx ──────────
export interface FarmMapFarmer {
  id:                     string;
  farmer_name:            string;
  satellite_status:       'pending' | 'compliant' | 'risk' | 'failed';
  deforestation_detected: boolean;
  satellite_checked_at:   string | null;
  gps_latitude:           number;
  gps_longitude:          number;
  land_area_hectares:     number;
  village:                string | null;
  district:               string | null;
  state:                  string | null;
  crop_type:              string | null;
  shipment_id:            string;
}

interface FarmMapProps {
  farmers:          FarmMapFarmer[];
  height:           number;
  selectedFarmerId: string | null;
  onFarmerClick:    (farmer: FarmMapFarmer) => void;
}

// ─── Satellite status → map pin colour ───────────────────────────────────────
const PIN_COLORS: Record<FarmMapFarmer['satellite_status'], { fill: string; stroke: string; label: string }> = {
  compliant: { fill: '#22c55e', stroke: '#15803d', label: 'Compliant'  },
  risk:      { fill: '#f97316', stroke: '#c2410c', label: 'At Risk'    },
  failed:    { fill: '#ef4444', stroke: '#b91c1c', label: 'Failed'     },
  pending:   { fill: '#94a3b8', stroke: '#475569', label: 'Pending'    },
};

// ─── SVG pin markup (returned as DivIcon HTML) ───────────────────────────────
function makePinSvg(status: FarmMapFarmer['satellite_status'], selected: boolean): string {
  const { fill, stroke } = PIN_COLORS[status];
  const size   = selected ? 36 : 28;
  const ring   = selected ? `<circle cx="18" cy="18" r="16" fill="${fill}22" stroke="${fill}" stroke-width="1.5"/>` : '';
  // Outer SVG is 36×42 always — pin point at bottom-centre
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${Math.round(size * 1.2)}" viewBox="0 0 36 42">
      ${ring}
      <path d="M18 2C11.4 2 6 7.4 6 14c0 9 12 26 12 26s12-17 12-26c0-6.6-5.4-12-12-12z"
            fill="${fill}" stroke="${stroke}" stroke-width="${selected ? 2.5 : 1.8}"/>
      <circle cx="18" cy="14" r="5" fill="white" opacity="0.9"/>
    </svg>
  `.trim();
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function FarmerMap({
  farmers,
  height,
  selectedFarmerId,
  onFarmerClick,
}: FarmMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Keep refs so useEffect closures always see current values
  const mapRef        = useRef<unknown>(null);
  const markersRef    = useRef<Map<string, unknown>>(new Map());
  const initialised   = useRef(false);

  // ── Bootstrap Leaflet from CDN (no npm install needed) ──────────────────────
  useEffect(() => {
    if (initialised.current) return;
    if (!containerRef.current)  return;
    if (farmers.length === 0)   return;

    // Inject Leaflet CSS
    if (!document.getElementById('leaflet-css')) {
      const link  = document.createElement('link');
      link.id     = 'leaflet-css';
      link.rel    = 'stylesheet';
      link.href   = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
      link.crossOrigin = '';
      document.head.appendChild(link);
    }

    // Inject Leaflet JS
    const loadLeaflet = () => new Promise<void>((resolve, reject) => {
      if ((window as unknown as Record<string, unknown>).L) { resolve(); return; }
      const script = document.createElement('script');
      script.src   = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV/XN/WLI=';
      script.crossOrigin = '';
      script.onload  = () => resolve();
      script.onerror = () => reject(new Error('Leaflet failed to load'));
      document.head.appendChild(script);
    });

    loadLeaflet().then(() => {
      if (!containerRef.current) return;
      const L = (window as unknown as Record<string, unknown>).L as typeof import('leaflet');

      // Centre on mean lat/lon of all farmers
      const lats = farmers.map(f => Number(f.gps_latitude)).filter(Boolean);
      const lons = farmers.map(f => Number(f.gps_longitude)).filter(Boolean);
      if (!lats.length) return;
      const centerLat = lats.reduce((a, b) => a + b, 0) / lats.length;
      const centerLon = lons.reduce((a, b) => a + b, 0) / lons.length;

      const map = L.map(containerRef.current, {
        center:    [centerLat, centerLon],
        zoom:      10,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        { attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }
      ).addTo(map);

      // Add pins
      farmers.forEach(farmer => {
        const lat = Number(farmer.gps_latitude);
        const lon = Number(farmer.gps_longitude);
        if (!lat || !lon) return;

        const isSel  = farmer.id === selectedFarmerId;
        const icon   = L.divIcon({
          html:        makePinSvg(farmer.satellite_status, isSel),
          className:   '',
          iconSize:    [isSel ? 36 : 28, isSel ? 43 : 34],
          iconAnchor:  [isSel ? 18 : 14, isSel ? 43 : 34],
          popupAnchor: [0, -(isSel ? 43 : 34)],
        });

        const marker = L.marker([lat, lon], { icon });

        // Popup
        const cfg        = PIN_COLORS[farmer.satellite_status];
        const location   = [farmer.village, farmer.district, farmer.state].filter(Boolean).join(', ');
        const checkedAt  = farmer.satellite_checked_at
          ? new Date(farmer.satellite_checked_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
          : 'Not checked';

        marker.bindPopup(`
          <div style="font-family:'Inter',system-ui,sans-serif;min-width:180px;padding:4px 0">
            <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#0f172a">${farmer.farmer_name}</p>
            ${location ? `<p style="margin:0 0 5px;font-size:12px;color:#64748b">${location}</p>` : ''}
            <div style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:20px;background:${cfg.fill}22;margin-bottom:6px">
              <span style="width:7px;height:7px;border-radius:50%;background:${cfg.fill};display:inline-block"></span>
              <span style="font-size:11px;font-weight:700;color:${cfg.stroke}">${cfg.label}</span>
            </div>
            <p style="margin:0;font-size:11px;color:#94a3b8">${farmer.land_area_hectares} ha · Checked: ${checkedAt}</p>
          </div>
        `, { maxWidth: 260 });

        marker.on('click', () => onFarmerClick(farmer));
        marker.addTo(map);
        markersRef.current.set(farmer.id, marker);
      });

      mapRef.current  = map;
      initialised.current = true;

      // Fit bounds to all markers
      const coords = farmers
        .map(f => [Number(f.gps_latitude), Number(f.gps_longitude)])
        .filter(([lat, lon]) => lat && lon) as [number, number][];

      if (coords.length > 1) {
        map.fitBounds(L.latLngBounds(coords), { padding: [32, 32], maxZoom: 13 });
      }
    }).catch(console.error);

    return () => {
      if (mapRef.current) {
        (mapRef.current as { remove: () => void }).remove();
        mapRef.current = null;
        initialised.current = false;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  // ── Update pin icons when selection changes ───────────────────────────────
  useEffect(() => {
    const L = (window as unknown as Record<string, unknown>).L as typeof import('leaflet') | undefined;
    if (!L || !mapRef.current) return;

    markersRef.current.forEach((marker, farmerId) => {
      const farmer = farmers.find(f => f.id === farmerId);
      if (!farmer) return;
      const isSel = farmerId === selectedFarmerId;
      const icon  = L.divIcon({
        html:        makePinSvg(farmer.satellite_status, isSel),
        className:   '',
        iconSize:    [isSel ? 36 : 28, isSel ? 43 : 34],
        iconAnchor:  [isSel ? 18 : 14, isSel ? 43 : 34],
        popupAnchor: [0, -(isSel ? 43 : 34)],
      });
      (marker as { setIcon: (i: unknown) => void }).setIcon(icon);
    });
  }, [selectedFarmerId, farmers]);

  // ── Empty state ───────────────────────────────────────────────────────────
  if (farmers.length === 0) {
    return (
      <div
        style={{
          height,
          background:     '#f0f4ff',
          borderRadius:   14,
          border:         '1px solid #e4eaf4',
          display:        'flex',
          flexDirection:  'column',
          alignItems:     'center',
          justifyContent: 'center',
          gap:            10,
        }}
      >
        <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
        <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
          Add farmers with GPS coordinates to see them on the map
        </p>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', border: '1px solid #e2e8f0', animation: 'nx-fadeIn 0.3s ease both' }}>
      {/* Leaflet map container */}
      <div ref={containerRef} style={{ height, width: '100%' }} />

      {/* Legend */}
      <div
        style={{
          position:     'absolute',
          bottom:       12,
          left:         12,
          background:   'rgba(255,255,255,0.95)',
          borderRadius: 10,
          padding:      '8px 12px',
          display:      'flex',
          flexDirection:'column',
          gap:          5,
          boxShadow:    '0 2px 10px rgba(0,0,0,0.1)',
          zIndex:       400,
          backdropFilter: 'blur(4px)',
        }}
      >
        <p style={{ margin: 0, fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>
          Compliance status
        </p>
        {(Object.entries(PIN_COLORS) as [FarmMapFarmer['satellite_status'], typeof PIN_COLORS[keyof typeof PIN_COLORS]][]).map(([status, cfg]) => (
          <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.fill, flexShrink: 0 }} />
            <span style={{ fontSize: 11, color: '#374151', fontWeight: 500 }}>{cfg.label}</span>
            <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 2 }}>
              ({farmers.filter(f => f.satellite_status === status).length})
            </span>
          </div>
        ))}
      </div>

      {/* Farm count badge */}
      <div
        style={{
          position:     'absolute',
          top:          12,
          right:        12,
          background:   'rgba(255,255,255,0.95)',
          borderRadius: 8,
          padding:      '5px 11px',
          fontSize:     12,
          fontWeight:   700,
          color:        '#0f172a',
          boxShadow:    '0 2px 8px rgba(0,0,0,0.1)',
          zIndex:       400,
          backdropFilter: 'blur(4px)',
        }}
      >
        {farmers.length} farm{farmers.length !== 1 ? 's' : ''} plotted
      </div>
    </div>
  );
}
