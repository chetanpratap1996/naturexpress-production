'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import type * as Leaflet from 'leaflet';
import { computeCentroid, type PreCheckPlot } from '@/lib/eudrPreCheckEngine';
import { Layers, Crosshair } from 'lucide-react';

interface PreCheckMapProps {
  plots: PreCheckPlot[];
  plotStatuses: Array<'ready' | 'warning' | 'error'>;
  selectedIndex: number | null;
  pinMode?: boolean;
  onSelectPlot?: (idx: number) => void;
  onAddPin?: (lat: number, lng: number) => void;
  height?: number;
}

const STATUS_STYLE = {
  ready: { stroke: '#0f4c3a', fill: '#276d50', badge: '#0f4c3a' },
  warning: { stroke: '#b45309', fill: '#f59e0b', badge: '#d97706' },
  error: { stroke: '#be123c', fill: '#f43f5e', badge: '#e11d48' },
} as const;

export default function PreCheckMap({
  plots,
  plotStatuses,
  selectedIndex,
  pinMode = false,
  onSelectPlot,
  onAddPin,
  height = 420,
}: PreCheckMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerGroupRef = useRef<Leaflet.LayerGroup | null>(null);
  const leafletRef = useRef<typeof Leaflet | null>(null);
  const tileLayerRef = useRef<Leaflet.TileLayer | null>(null);
  const onAddPinRef = useRef(onAddPin);
  const pinModeRef = useRef(pinMode);

  const [basemap, setBasemap] = useState<'satellite' | 'street'>('satellite');

  useEffect(() => {
    onAddPinRef.current = onAddPin;
  }, [onAddPin]);

  useEffect(() => {
    pinModeRef.current = pinMode;
  }, [pinMode]);

  // Initialize Leaflet map once
  useEffect(() => {
    let destroyed = false;
    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import('leaflet')).default;
      if (destroyed || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: [12.85, 75.78], // Heart of Indian coffee belt (Kodagu / Chikmagalur)
        zoom: 8,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      const tile = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Imagery © Esri',
          maxZoom: 19,
        }
      ).addTo(map);
      tileLayerRef.current = tile;

      const lg = L.layerGroup().addTo(map);
      layerGroupRef.current = lg;
      mapRef.current = map;

      map.on('click', (e: Leaflet.LeafletMouseEvent) => {
        if (pinModeRef.current && onAddPinRef.current) {
          onAddPinRef.current(
            Math.round(e.latlng.lat * 1_000_000) / 1_000_000,
            Math.round(e.latlng.lng * 1_000_000) / 1_000_000
          );
        }
      });
    }
    init();

    return () => {
      destroyed = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  // Switch basemap tiles cleanly
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const url =
      basemap === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    const attribution =
      basemap === 'satellite' ? 'Imagery © Esri' : '© OpenStreetMap contributors';
    tileLayerRef.current = L.tileLayer(url, { attribution, maxZoom: 19 }).addTo(map);
  }, [basemap]);

  // Render plots whenever data or status changes
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const lg = layerGroupRef.current;
    if (!L || !map || !lg) return;

    lg.clearLayers();
    const bounds: [number, number][] = [];

    plots.forEach((p, idx) => {
      const status = plotStatuses[idx] || 'ready';
      const st = STATUS_STYLE[status];
      const isSelected = selectedIndex === idx;

      const popupHtml = `
        <div style="font-family:Inter,system-ui,sans-serif;min-width:170px;line-height:1.4">
          <div style="font-weight:700;font-size:13px;color:#0d1411;margin-bottom:2px">${p.name.replace(/</g, '&lt;')}</div>
          <div style="font-size:11px;color:#475569">
            Type: <b>${p.geometry.type}</b> · Area: <b>${p.areaHa > 0 ? `${p.areaHa.toFixed(2)} ha` : 'Unspecified'}</b><br/>
            Precision: <b>${p.rawMinDecimals} decimals</b><br/>
            Status: <b style="color:${st.stroke}">${status.toUpperCase()}</b>
          </div>
        </div>
      `;

      if (p.geometry.type === 'Point') {
        const [lng, lat] = p.geometry.coordinates;
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
          return;
        }
        bounds.push([lat, lng]);
        const icon = L.divIcon({
          className: '',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          html: `<div style="
            width:28px;height:28px;border-radius:9999px;
            background:${st.badge};color:#fff;font-weight:800;font-size:12px;
            display:flex;align-items:center;justify-content:center;
            border:${isSelected ? '3px solid #fff' : '2px solid #fff'};
            box-shadow:${isSelected ? `0 0 0 4px ${st.fill}66, 0 6px 14px rgba(0,0,0,.3)` : '0 3px 10px rgba(0,0,0,.28)'};
          ">${idx + 1}</div>`,
        });
        const marker = L.marker([lat, lng], { icon }).addTo(lg).bindPopup(popupHtml);
        marker.on('click', () => onSelectPlot?.(idx));
      } else if (p.geometry.type === 'Polygon') {
        const latLngs = p.geometry.coordinates[0]
          .filter(([lng, lat]) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180)
          .map(([lng, lat]) => [lat, lng] as [number, number]);
        if (latLngs.length < 3) return;
        latLngs.forEach((pt) => bounds.push(pt));
        const poly = L.polygon(latLngs, {
          color: st.stroke,
          fillColor: st.fill,
          fillOpacity: isSelected ? 0.38 : 0.25,
          weight: isSelected ? 4 : 2.5,
          dashArray: status === 'error' ? '6,5' : undefined,
        })
          .addTo(lg)
          .bindPopup(popupHtml);
        poly.on('click', () => onSelectPlot?.(idx));
      } else if (p.geometry.type === 'MultiPolygon') {
        p.geometry.coordinates.forEach((mp) => {
          const latLngs = (mp[0] || [])
            .filter(([lng, lat]) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180)
            .map(([lng, lat]) => [lat, lng] as [number, number]);
          if (latLngs.length < 3) return;
          latLngs.forEach((pt) => bounds.push(pt));
          const poly = L.polygon(latLngs, {
            color: st.stroke,
            fillColor: st.fill,
            fillOpacity: isSelected ? 0.38 : 0.25,
            weight: isSelected ? 4 : 2.5,
          })
            .addTo(lg)
            .bindPopup(popupHtml);
          poly.on('click', () => onSelectPlot?.(idx));
        });
      }
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 15, { animate: true });
    } else if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [38, 38], maxZoom: 16, animate: true });
    }
  }, [plots, plotStatuses, selectedIndex, onSelectPlot]);

  // Smooth fly to selected plot
  useEffect(() => {
    if (selectedIndex === null || !mapRef.current || !plots[selectedIndex]) return;
    const c = computeCentroid(plots[selectedIndex].geometry);
    if (Number.isFinite(c.lat) && Number.isFinite(c.lng) && Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180) {
      mapRef.current.flyTo([c.lat, c.lng], Math.max(mapRef.current.getZoom(), 15), { duration: 0.5 });
    }
  }, [selectedIndex, plots]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-[#e5e4de] bg-[#092f24]">
      <div
        ref={containerRef}
        style={{ height, width: '100%' }}
        className={pinMode ? 'cursor-crosshair' : ''}
      />

      {/* Top-right layer toggle */}
      <div className="absolute top-3 right-3 z-[400] flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setBasemap((b) => (b === 'satellite' ? 'street' : 'satellite'))}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 backdrop-blur-sm border border-[#e5e4de] text-xs font-semibold text-[#0d1411] shadow-sm hover:bg-white transition"
        >
          <Layers className="w-3.5 h-3.5 text-[#0f4c3a]" />
          {basemap === 'satellite' ? 'Street View' : 'Satellite'}
        </button>
      </div>

      {/* Pin-mode hint badge */}
      {pinMode && (
        <div className="absolute top-3 left-3 z-[400] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f4c3a]/95 text-white text-xs font-semibold shadow-sm backdrop-blur-sm">
          <Crosshair className="w-3.5 h-3.5" />
          Click map to drop GPS pin ({plots.length}/5)
        </div>
      )}

      {/* Bottom-left legend */}
      <div className="absolute bottom-3 left-3 z-[400] flex items-center gap-3 px-3 py-1.5 rounded-lg bg-white/92 backdrop-blur-sm border border-[#e5e4de] text-[11px] font-semibold text-[#0d1411] shadow-sm">
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0f4c3a]" /> Ready
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Warning
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> Error
        </span>
      </div>
    </div>
  );
}
