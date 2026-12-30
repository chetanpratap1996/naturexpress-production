'use client';

// Leaflet CSS must be a static import so Next.js bundles it — never load from CDN.
import 'leaflet/dist/leaflet.css';

import { useEffect, useRef, useState } from 'react';
import type * as Leaflet from 'leaflet';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function escapeHtml(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hasValidCoords(f: { gps_latitude: number; gps_longitude: number }): boolean {
  return Number.isFinite(Number(f.gps_latitude)) && Number.isFinite(Number(f.gps_longitude));
}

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
  geometry_geojson?: { type: string; coordinates: unknown } | null;
}

interface Props {
  farmers: FarmerPin[];
  height: number;
  selectedFarmerId: string | null;
  onFarmerClick: (farmer: FarmerPin) => void;
}

// ─── Pin colours by satellite_status ─────────────────────────────────────────
const PIN: Record<string, { pin: string; stroke: string; badge: string; label: string }> = {
  compliant: { pin: '#22c55e', stroke: '#15803d', badge: '#dcfce7', label: 'No Change' },
  risk:      { pin: '#f97316', stroke: '#c2410c', badge: '#ffedd5', label: 'Review'    },
  failed:    { pin: '#ef4444', stroke: '#b91c1c', badge: '#fee2e2', label: 'Flagged'   },
  pending:   { pin: '#60a5fa', stroke: '#1d4ed8', badge: '#dbeafe', label: 'Pending'   },
};

const BASEMAPS = {
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Imagery © <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a>, Earthstar Geographics',
    maxZoom: 19,
  },
  street: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    maxZoom: 19,
  },
} as const;

// ─── Component ────────────────────────────────────────────────────────────────
export default function FarmerMap({ farmers, height, selectedFarmerId, onFarmerClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef       = useRef<Leaflet.Map | null>(null);
  const tileRef      = useRef<Leaflet.TileLayer | null>(null);
  const markersRef   = useRef<Map<string, Leaflet.Marker>>(new Map());
  const polygonsRef  = useRef<Map<string, Leaflet.Polygon[]>>(new Map());
  const [basemap, setBasemap] = useState<'satellite' | 'street'>('satellite');

  // Latest-value refs so closure-captured effects never go stale
  const farmersRef  = useRef(farmers);
  const selectedRef = useRef(selectedFarmerId);
  const clickRef    = useRef(onFarmerClick);
  farmersRef.current  = farmers;
  selectedRef.current = selectedFarmerId;
  clickRef.current    = onFarmerClick;

  // ── Place / replace all markers & polygons ──────────────────────────────────
  function placeMarkers(L: typeof Leaflet): void {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach(m => m.remove());
    markersRef.current.clear();
    polygonsRef.current.forEach(list => list.forEach(p => p.remove()));
    polygonsRef.current.clear();

    const valid = farmersRef.current.filter(hasValidCoords);
    const boundLayers: Leaflet.Layer[] = [];

    valid.forEach(farmer => {
      const cfg   = PIN[farmer.satellite_status] ?? PIN.pending;
      const isSel = farmer.id === selectedRef.current;
      const sz    = isSel ? 20 : 14;
      const farmerPolys: Leaflet.Polygon[] = [];

      // Render EUDR Polygon & MultiPolygon boundaries if present
      const geom = farmer.geometry_geojson;
      const polyRings: number[][][][] = [];
      if (geom && geom.type === 'Polygon' && Array.isArray(geom.coordinates)) {
        polyRings.push(geom.coordinates as number[][][]);
      } else if (geom && geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
        (geom.coordinates as number[][][][]).forEach(p => {
          if (Array.isArray(p)) polyRings.push(p);
        });
      }

      polyRings.forEach(polyCoords => {
        const ring = polyCoords[0];
        if (Array.isArray(ring) && ring.length >= 3) {
          const latLngs = ring.map(([lng, lat]) => [Number(lat), Number(lng)] as [number, number]);
          const poly = L.polygon(latLngs, {
            color: isSel ? '#fef08a' : '#4ade80',
            fillColor: cfg.pin,
            fillOpacity: isSel ? 0.35 : 0.24,
            weight: isSel ? 3 : 2.5,
          })
            .addTo(map)
            .on('click', () => { clickRef.current(farmer); });
          farmerPolys.push(poly);
          boundLayers.push(poly);
        }
      });

      if (farmerPolys.length > 0) {
        polygonsRef.current.set(farmer.id, farmerPolys);
      }

      const icon = L.divIcon({
        className: '',
        html: `<div style="
          width:${sz}px;height:${sz}px;
          background:${cfg.pin};
          border:2.5px solid #fff;
          outline:2px solid ${cfg.stroke};
          border-radius:50%;
          cursor:pointer;
          transition:transform 0.15s;
          box-shadow:0 2px 8px rgba(0,0,0,0.45);
          ${isSel ? 'animation:nx-pin-pulse 1.5s ease-in-out infinite;' : ''}
        "></div>`,
        iconSize:    [sz, sz],
        iconAnchor:  [sz / 2, sz / 2],
        popupAnchor: [0, -(sz / 2 + 6)],
      });

      const loc = escapeHtml([farmer.village, farmer.district, farmer.state].filter(Boolean).join(', ') || '—');
      const safeName = escapeHtml(farmer.farmer_name);
      const safeCrop = escapeHtml(farmer.crop_type);
      const coordsLabel = `${Number(farmer.gps_latitude).toFixed(6)}, ${Number(farmer.gps_longitude).toFixed(6)}`;
      const popup = `
        <div style="font-family:Inter,system-ui,sans-serif;min-width:196px;padding:2px 0">
          <p style="font-weight:700;font-size:13px;margin:0 0 3px;color:#0f172a">${safeName}</p>
          <p style="font-size:11px;color:#64748b;margin:0 0 6px;line-height:1.4">${loc}</p>
          <p style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;color:#475569;margin:0 0 8px">WGS 84: ${coordsLabel}</p>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <span style="background:${cfg.badge};color:${cfg.stroke};font-size:10px;font-weight:700;padding:2px 8px;border-radius:6px">${cfg.label}</span>
            <span style="color:#475569;font-size:11px;font-weight:600">${Number(farmer.land_area_hectares).toFixed(2)} ha</span>
          </div>
          ${farmer.deforestation_detected
            ? '<p style="margin:7px 0 0;font-size:11px;color:#b91c1c;font-weight:700">⚠ Deforestation detected</p>'
            : ''}
          ${safeCrop
            ? `<p style="margin:5px 0 0;font-size:10px;color:#64748b">${safeCrop}</p>`
            : ''}
        </div>`;

      const marker = L.marker([Number(farmer.gps_latitude), Number(farmer.gps_longitude)], { icon })
        .addTo(map)
        .bindPopup(popup, {
          maxWidth: 250,
          closeButton: true,
          autoPanPaddingTopLeft: [16, 56],
          autoPanPaddingBottomRight: [16, 48],
        })
        .on('click', () => { clickRef.current(farmer); });

      markersRef.current.set(farmer.id, marker);
      boundLayers.push(marker);
    });

    // Focus selected plot (zoom to polygon or close satellite zoom for point)
    if (selectedRef.current) {
      const selPolys = polygonsRef.current.get(selectedRef.current);
      const selMarker = markersRef.current.get(selectedRef.current);
      if (selPolys && selPolys.length > 0) {
        const group = L.featureGroup(selPolys);
        try {
          if (group.getBounds().isValid()) {
            map.fitBounds(group.getBounds().pad(0.45), { maxZoom: 17, animate: true });
          }
        } catch { /* ignore */ }
      } else if (selMarker) {
        map.setView(selMarker.getLatLng(), Math.max(map.getZoom(), 15), { animate: true });
      }
      if (selMarker) selMarker.openPopup();
    } else if (boundLayers.length > 1 || polygonsRef.current.size > 0) {
      const group = L.featureGroup(boundLayers);
      try { if (group.getBounds().isValid()) map.fitBounds(group.getBounds().pad(0.22)); }
      catch { /* invalid bounds — skip */ }
    } else if (valid.length === 1) {
      map.setView([Number(valid[0].gps_latitude), Number(valid[0].gps_longitude)], 14);
    }
  }

  // ── Init map (once on mount) ─────────────────────────────────────────────────
  useEffect(() => {
    let destroyed = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import('leaflet')).default;
      if (destroyed || !containerRef.current || mapRef.current) return;

      const valid = farmersRef.current.filter(hasValidCoords);
      const center: [number, number] = valid.length > 0
        ? [Number(valid[0].gps_latitude), Number(valid[0].gps_longitude)]
        : [12.94, 75.77]; // Western Ghats coffee belt default
      const zoom = valid.length === 0 ? 7 : valid.length === 1 ? 14 : 9;

      const map = L.map(containerRef.current, {
        center,
        zoom,
        zoomControl: true,
        scrollWheelZoom: false,
        attributionControl: true,
      });

      const cfg = BASEMAPS[basemap];
      tileRef.current = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: cfg.maxZoom,
      }).addTo(map);

      mapRef.current = map;
      placeMarkers(L);

      requestAnimationFrame(() => { map.invalidateSize(); });
    }

    initMap();

    return () => {
      destroyed = true;
      if (mapRef.current) {
        markersRef.current.forEach(m => m.remove());
        markersRef.current.clear();
        polygonsRef.current.forEach(list => list.forEach(p => p.remove()));
        polygonsRef.current.clear();
        mapRef.current.remove();
        mapRef.current = null;
        tileRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Switch Satellite / Street basemap ───────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current) return;
    import('leaflet').then(mod => {
      const L = mod.default;
      const map = mapRef.current;
      if (!map) return;
      if (tileRef.current) tileRef.current.remove();
      const cfg = BASEMAPS[basemap];
      tileRef.current = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: cfg.maxZoom,
      }).addTo(map);
      tileRef.current.bringToBack();
    });
  }, [basemap]);

  // ── Re-render markers whenever farmers list or selection changes ────────────
  useEffect(() => {
    if (!mapRef.current) return;
    import('leaflet').then(mod => {
      if (mapRef.current) placeMarkers(mod.default);
    });
  }, [farmers, selectedFarmerId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', height, animation: 'nx-map-fadein 0.4s ease both' }}>
      <div ref={containerRef} style={{ height: '100%', width: '100%' }} />

      {/* Basemap Toggle (Satellite vs Streets) */}
      <div
        role="group"
        aria-label="Map layer toggle"
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 500,
          display: 'inline-flex',
          background: 'rgba(255,255,255,0.94)',
          backdropFilter: 'blur(6px)',
          borderRadius: 9,
          padding: 3,
          gap: 2,
          boxShadow: '0 2px 10px rgba(0,0,0,0.16)',
          border: '1px solid #e2e8f0',
        }}
      >
        {(['satellite', 'street'] as const).map(mode => (
          <button
            key={mode}
            type="button"
            onClick={() => setBasemap(mode)}
            style={{
              padding: '5px 10px',
              borderRadius: 6,
              border: 'none',
              background: basemap === mode ? '#0f4c3a' : 'transparent',
              color: basemap === mode ? '#fff' : '#334155',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {mode === 'satellite' ? 'Satellite' : 'Streets'}
          </button>
        ))}
      </div>

      {/* Legend strip — positioned cleanly above bottom attribution for mobile safety */}
      <div
        style={{
          position: 'absolute',
          bottom: 26,
          left: 10,
          zIndex: 500,
          background: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(6px)',
          borderRadius: 9,
          padding: '5px 10px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          boxShadow: '0 2px 12px rgba(0,0,0,0.14)',
          border: '1px solid #e2e8f0',
          maxWidth: 'calc(100% - 20px)',
        }}
      >
        {Object.entries(PIN).map(([key, cfg]) => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.pin, border: `2px solid ${cfg.stroke}`, flexShrink: 0 }} />
            <span style={{ fontSize: 10, fontWeight: 600, color: '#334155' }}>{cfg.label}</span>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes nx-map-fadein { from { opacity: 0 } to { opacity: 1 } }
        @keyframes nx-pin-pulse  {
          0%,100% { box-shadow: 0 0 0 4px transparent, 0 2px 8px rgba(0,0,0,0.35); }
          50%     { box-shadow: 0 0 0 9px rgba(250,204,21,0.35), 0 2px 8px rgba(0,0,0,0.35); }
        }
        .leaflet-container              { font-family: Inter, system-ui, sans-serif !important; }
        .leaflet-popup-content-wrapper  { border-radius: 12px !important; box-shadow: 0 8px 30px rgba(15,23,42,0.18) !important; border: 1px solid #e2e8f0 !important; }
        .leaflet-popup-content          { margin: 12px 14px !important; }
        .leaflet-popup-tip-container    { display: none; }
        .leaflet-control-attribution    { font-size: 9px !important; background: rgba(255,255,255,0.88) !important; }
        .leaflet-zoom-in, .leaflet-zoom-out { border-radius: 6px !important; }
      `}</style>
    </div>
  );
}
