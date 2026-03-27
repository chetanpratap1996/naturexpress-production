'use client';

import { useEffect, useRef } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface FarmerPin {
  id: string;
  farmer_name: string;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  satellite_status: string;
  deforestation_detected: boolean;
  village?: string | null;
  district?: string | null;
  state?: string | null;
  crop_type?: string | null;
  shipment_id?: string;
  satellite_checked_at?: string | null;
}

interface Props {
  farmers: FarmerPin[];
  height: number;
  selectedFarmerId: string | null;
  onFarmerClick: (farmer: FarmerPin) => void;
}

// ─── Pin colours by satellite_status ─────────────────────────────────────────
const PIN: Record<string, { pin: string; stroke: string; badge: string; label: string }> = {
  compliant: { pin: '#22c55e', stroke: '#15803d', badge: '#dcfce7', label: 'Compliant' },
  risk:      { pin: '#f97316', stroke: '#c2410c', badge: '#ffedd5', label: 'At Risk'   },
  failed:    { pin: '#ef4444', stroke: '#b91c1c', badge: '#fee2e2', label: 'Failed'    },
  pending:   { pin: '#60a5fa', stroke: '#1d4ed8', badge: '#dbeafe', label: 'Scanning'  },
};

declare global {
  interface Window { L: unknown }
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function FarmerMap({ farmers, height, selectedFarmerId, onFarmerClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef       = useRef<unknown>(null);
  const markersRef   = useRef<Map<string, unknown>>(new Map());

  // Latest-value refs so effects don't go stale
  const farmersRef  = useRef(farmers);
  const selectedRef = useRef(selectedFarmerId);
  const clickRef    = useRef(onFarmerClick);
  farmersRef.current  = farmers;
  selectedRef.current = selectedFarmerId;
  clickRef.current    = onFarmerClick;

  // ── Place / replace all markers ─────────────────────────────────────────────
  function placeMarkers(L: unknown) {
    const lf  = L as any;
    const map = mapRef.current as any;
    if (!map) return;

    markersRef.current.forEach((m: any) => m.remove());
    markersRef.current.clear();

    const valid = farmersRef.current.filter(f => f.gps_latitude && f.gps_longitude);

    valid.forEach(farmer => {
      const cfg   = PIN[farmer.satellite_status] ?? PIN.pending;
      const isSel = farmer.id === selectedRef.current;
      const sz    = isSel ? 22 : 15;

      const icon = lf.divIcon({
        className: '',
        html: `<div style="
          width:${sz}px;height:${sz}px;
          background:${cfg.pin};
          border:2.5px solid ${cfg.stroke};
          border-radius:50%;
          cursor:pointer;
          transition:transform 0.15s;
          box-shadow:0 2px 8px rgba(0,0,0,0.32);
          ${isSel ? `animation:nx-pin-pulse 1.5s ease-in-out infinite;` : ''}
        "></div>`,
        iconSize:    [sz, sz],
        iconAnchor:  [sz / 2, sz / 2],
        popupAnchor: [0, -(sz / 2 + 6)],
      });

      const loc = [farmer.village, farmer.district, farmer.state].filter(Boolean).join(', ') || '—';
      const popup = `
        <div style="font-family:Inter,system-ui,sans-serif;min-width:180px;padding:2px 0">
          <p style="font-weight:700;font-size:13px;margin:0 0 3px;color:#0f172a">${farmer.farmer_name}</p>
          <p style="font-size:11px;color:#64748b;margin:0 0 8px;line-height:1.4">${loc}</p>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <span style="background:${cfg.badge};color:${cfg.stroke};font-size:10px;font-weight:700;padding:2px 8px;border-radius:6px">${cfg.label}</span>
            <span style="color:#94a3b8;font-size:11px">${Number(farmer.land_area_hectares).toFixed(2)} ha</span>
          </div>
          ${farmer.deforestation_detected
            ? `<p style="margin:7px 0 0;font-size:11px;color:#b91c1c;font-weight:700">⚠ Deforestation detected</p>`
            : ''}
          ${farmer.crop_type
            ? `<p style="margin:5px 0 0;font-size:10px;color:#94a3b8">${farmer.crop_type}</p>`
            : ''}
        </div>`;

      const marker = lf.marker([farmer.gps_latitude, farmer.gps_longitude], { icon })
        .addTo(map)
        .bindPopup(popup, { maxWidth: 240, closeButton: false })
        .on('click', () => { clickRef.current(farmer); });

      markersRef.current.set(farmer.id, marker);
    });

    // Auto-fit bounds when multiple markers
    if (valid.length > 1) {
      const group = lf.featureGroup(Array.from(markersRef.current.values() as any));
      try { if (group.getBounds().isValid()) map.fitBounds(group.getBounds().pad(0.15)); }
      catch { /* ignore */ }
    } else if (valid.length === 1) {
      map.setView([valid[0].gps_latitude, valid[0].gps_longitude], map.getZoom());
    }

    // Open popup for selected farmer
    if (selectedRef.current) {
      const m = markersRef.current.get(selectedRef.current) as any;
      if (m) m.openPopup();
    }
  }

  // ── Init map (once) ─────────────────────────────────────────────────────────
  useEffect(() => {
    // Leaflet CSS
    if (!document.getElementById('leaflet-css')) {
      const link = Object.assign(document.createElement('link'), {
        id: 'leaflet-css', rel: 'stylesheet',
        href: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
      });
      document.head.appendChild(link);
    }

    function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L   = (window as any).L;
      const valid = farmersRef.current.filter(f => f.gps_latitude && f.gps_longitude);
      const center: [number, number] = valid.length > 0
        ? [valid[0].gps_latitude, valid[0].gps_longitude]
        : [12.42, 75.73]; // Default: Coorg, Karnataka
      const zoom = valid.length === 0 ? 6 : valid.length === 1 ? 13 : 9;

      const map = L.map(containerRef.current, {
        center, zoom,
        zoomControl: true,
        scrollWheelZoom: true,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      mapRef.current = map;
      placeMarkers(L);
    }

    if ((window as any).L) {
      initMap();
    } else if (!document.getElementById('leaflet-js')) {
      const script = Object.assign(document.createElement('script'), {
        id: 'leaflet-js',
        src: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
      });
      script.onload = initMap;
      document.head.appendChild(script);
    } else {
      // Script tag exists but may still be loading — poll
      const poll = setInterval(() => {
        if ((window as any).L) { clearInterval(poll); initMap(); }
      }, 80);
      return () => clearInterval(poll);
    }

    return () => {
      if (mapRef.current) {
        (mapRef.current as any).remove();
        mapRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Re-render markers whenever farmers or selection changes ─────────────────
  useEffect(() => {
    const L = (window as any).L;
    if (L && mapRef.current) placeMarkers(L);
  }, [farmers, selectedFarmerId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', height, animation: 'nx-map-fadein 0.4s ease both' }}>
      <div ref={containerRef} style={{ height: '100%', width: '100%' }} />

      {/* Legend strip */}
      <div style={{ position: 'absolute', bottom: 10, left: 10, zIndex: 500, background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(6px)', borderRadius: 10, padding: '6px 12px', display: 'flex', gap: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.12)', border: '1px solid #e2e8f0' }}>
        {Object.entries(PIN).map(([key, cfg]) => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 9, height: 9, borderRadius: '50%', background: cfg.pin, border: `2px solid ${cfg.stroke}`, flexShrink: 0 }} />
            <span style={{ fontSize: 10, fontWeight: 600, color: '#374151' }}>{cfg.label}</span>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes nx-map-fadein { from { opacity: 0 } to { opacity: 1 } }
        @keyframes nx-pin-pulse  {
          0%,100% { box-shadow: 0 0 0 4px transparent, 0 2px 8px rgba(0,0,0,0.3); }
          50%     { box-shadow: 0 0 0 9px rgba(59,130,246,0.2), 0 2px 8px rgba(0,0,0,0.3); }
        }
        .leaflet-container              { font-family: Inter, system-ui, sans-serif !important; }
        .leaflet-popup-content-wrapper  { border-radius: 12px !important; box-shadow: 0 8px 30px rgba(15,23,42,0.15) !important; border: 1px solid #e2e8f0 !important; }
        .leaflet-popup-content          { margin: 12px 14px !important; }
        .leaflet-popup-tip-container    { display: none; }
        .leaflet-control-attribution    { font-size: 9px !important; }
        .leaflet-zoom-in, .leaflet-zoom-out { border-radius: 6px !important; }
      `}</style>
    </div>
  );
}
