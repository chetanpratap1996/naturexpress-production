'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import type * as Leaflet from 'leaflet';
import {
  computeCentroid,
  computePolygonAreaHectares,
  normalizePolygonRing,
  type GeoJSONPolygon,
} from '@/lib/geojsonUtils';

interface PolygonDrawerProps {
  initialLat: number;
  initialLng: number;
  initialPolygon?: GeoJSONPolygon | null;
  height?: number;
  onSave: (polygon: GeoJSONPolygon, centroid: { lat: number; lng: number }, areaHa: number) => Promise<void> | void;
}

export default function PolygonDrawer({
  initialLat,
  initialLng,
  initialPolygon,
  height = 360,
  onSave,
}: PolygonDrawerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerGroupRef = useRef<Leaflet.LayerGroup | null>(null);
  const leafletRef = useRef<typeof Leaflet | null>(null);

  const [points, setPoints] = useState<[number, number][]>(() => {
    if (initialPolygon?.coordinates?.[0]?.length) {
      const ring = initialPolygon.coordinates[0];
      // strip closing duplicate for editing
      const open = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]
        ? ring.slice(0, -1)
        : ring;
      return open.map(([lng, lat]) => [lat, lng]);
    }
    return [];
  });
  const [saving, setSaving] = useState(false);

  // Sync map layers whenever points change
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const lg = layerGroupRef.current;
    if (!L || !map || !lg) return;

    lg.clearLayers();

    // Center pin
    L.circleMarker([initialLat || 12.42, initialLng || 75.73], {
      radius: 5,
      color: '#1d4ed8',
      fillColor: '#60a5fa',
      fillOpacity: 0.9,
    }).addTo(lg);

    if (points.length >= 2) {
      L.polyline(points, { color: '#16a34a', weight: 2.5, dashArray: '5,5' }).addTo(lg);
    }
    if (points.length >= 3) {
      L.polygon(points, { color: '#16a34a', fillColor: '#22c55e', fillOpacity: 0.25, weight: 2.5 }).addTo(lg);
    }
    points.forEach(([lat, lng], i) => {
      L.circleMarker([lat, lng], {
        radius: 6,
        color: '#fff',
        weight: 2,
        fillColor: i === 0 ? '#1a56db' : '#16a34a',
        fillOpacity: 1,
      }).addTo(lg);
    });
  }, [points, initialLat, initialLng]);

  useEffect(() => {
    let destroyed = false;
    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import('leaflet')).default;
      if (destroyed || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;

      const center: [number, number] = [initialLat || 12.42, initialLng || 75.73];
      const map = L.map(containerRef.current, {
        center,
        zoom: 16,
        zoomControl: true,
      });

      // Satellite imagery layer (Esri World Imagery) for accurate farm boundary tracing
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles © Esri',
        maxZoom: 19,
      }).addTo(map);

      const lg = L.layerGroup().addTo(map);
      layerGroupRef.current = lg;
      mapRef.current = map;

      map.on('click', (e: Leaflet.LeafletMouseEvent) => {
        setPoints(prev => [...prev, [e.latlng.lat, e.latlng.lng]]);
      });

      // Trigger initial draw
      setPoints(p => [...p]);
    }
    init();
    return () => {
      destroyed = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [initialLat, initialLng]);

  const ringLngLat = normalizePolygonRing(points.map(([lat, lng]) => [lng, lat]));
  const calculatedAreaHa = points.length >= 3 ? computePolygonAreaHectares(ringLngLat) : 0;

  async function handleSave() {
    if (points.length < 3) return;
    setSaving(true);
    try {
      const poly: GeoJSONPolygon = { type: 'Polygon', coordinates: [ringLngLat] };
      const centroid = computeCentroid(poly);
      await onSave(poly, centroid, calculatedAreaHa);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <p style={{ margin: 0, fontSize: 12, color: '#475569' }}>
          Click corners of the farm on the satellite map to trace its boundary ({points.length} vertices{calculatedAreaHa > 0 ? ` · ~${calculatedAreaHa} ha` : ''}).
        </p>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            onClick={() => setPoints(p => p.slice(0, -1))}
            disabled={points.length === 0}
            style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', fontSize: 12, fontWeight: 600, color: '#475569', cursor: points.length ? 'pointer' : 'not-allowed' }}
          >
            Undo Point
          </button>
          <button
            type="button"
            onClick={() => setPoints([])}
            disabled={points.length === 0}
            style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', fontSize: 12, fontWeight: 600, color: '#b91c1c', cursor: points.length ? 'pointer' : 'not-allowed' }}
          >
            Clear
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={points.length < 3 || saving}
            style={{ padding: '6px 14px', borderRadius: 8, border: 'none', background: points.length >= 3 ? '#16a34a' : '#cbd5e1', fontSize: 12, fontWeight: 700, color: '#fff', cursor: points.length >= 3 && !saving ? 'pointer' : 'not-allowed' }}
          >
            {saving ? 'Saving…' : 'Save Polygon'}
          </button>
        </div>
      </div>
      <div ref={containerRef} style={{ height, width: '100%', borderRadius: 12, border: '1px solid #cbd5e1', overflow: 'hidden' }} />
    </div>
  );
}
