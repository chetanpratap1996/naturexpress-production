'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ShipmentFarmer } from '@/types';

interface FarmerMapProps {
  farmers: ShipmentFarmer[];
  height?: string;
}

export default function FarmerMap({ farmers, height = '500px' }: FarmerMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mapContainerRef.current || farmers.length === 0) return;

    // Clean up existing map
    if (mapRef.current) {
      mapRef.current.remove();
    }

    // Calculate center point
    const avgLat = farmers.reduce((sum, f) => sum + f.gps_latitude, 0) / farmers.length;
    const avgLng = farmers.reduce((sum, f) => sum + f.gps_longitude, 0) / farmers.length;

    // Initialize map
    const map = L.map(mapContainerRef.current).setView([avgLat, avgLng], 10);
    mapRef.current = map;

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    // Custom marker icons
    const createIcon = (color: string) => {
      return L.divIcon({
        className: 'custom-marker',
        html: `
          <div style="
            background-color: ${color};
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 3px solid white;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          "></div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
    };

    const icons = {
      compliant: createIcon('#10b981'), // Green
      risk: createIcon('#ef4444'),      // Red
      pending: createIcon('#f59e0b'),    // Yellow
    };

    // Add markers for each farmer
    farmers.forEach((farmer) => {
      const getIcon = (status: string) => {
  if (status === 'compliant') return icons.compliant;
  if (status === 'risk' || status === 'failed') return icons.risk;
  return icons.pending;
};

const icon = getIcon(farmer.satellite_status);
      
      const marker = L.marker([farmer.gps_latitude, farmer.gps_longitude], { icon })
        .addTo(map);

      // Popup with farmer details
      const popupContent = `
        <div style="min-width: 200px;">
          <h3 style="margin: 0 0 8px 0; font-weight: bold; font-size: 14px;">
            ${farmer.farmer_name}
          </h3>
          <div style="font-size: 12px; color: #666;">
            <p style="margin: 4px 0;"><strong>Village:</strong> ${farmer.village || 'N/A'}</p>
            <p style="margin: 4px 0;"><strong>District:</strong> ${farmer.district || 'N/A'}</p>
            <p style="margin: 4px 0;"><strong>Land:</strong> ${farmer.land_area_hectares} hectares</p>
            <p style="margin: 4px 0;"><strong>Crop:</strong> ${farmer.crop_type}</p>
            <p style="margin: 8px 0 4px 0;">
              <span style="
                display: inline-block;
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 11px;
                font-weight: bold;
                background-color: ${
                  farmer.satellite_status === 'compliant' ? '#d1fae5' :
                  farmer.satellite_status === 'risk' ? '#fee2e2' : '#fef3c7'
                };
                color: ${
                  farmer.satellite_status === 'compliant' ? '#065f46' :
                  farmer.satellite_status === 'risk' ? '#991b1b' : '#92400e'
                };
              ">
                ${farmer.satellite_status === 'compliant' ? '✅' :
                  farmer.satellite_status === 'risk' ? '⚠️' : '⏳'}
                ${farmer.satellite_status.toUpperCase()}
              </span>
            </p>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent);
    });

    // Fit bounds to show all markers
    if (farmers.length > 0) {
      const bounds = L.latLngBounds(
        farmers.map(f => [f.gps_latitude, f.gps_longitude] as [number, number])
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    }

    // Cleanup
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [farmers]);

  if (farmers.length === 0) {
    return (
      <div 
        className="flex items-center justify-center bg-gray-100 rounded-lg"
        style={{ height }}
      >
        <p className="text-gray-500">No farmer data to display</p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div 
        ref={mapContainerRef} 
        style={{ height, width: '100%' }}
        className="rounded-lg overflow-hidden border-2 border-gray-200 shadow-lg"
      />
      
      {/* Legend */}
      <div className="absolute bottom-4 right-4 bg-white rounded-lg shadow-lg p-4 z-[1000]">
        <h4 className="text-sm font-bold text-gray-900 mb-2">Satellite Status</h4>
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-green-500 border-2 border-white shadow"></div>
            <span>Compliant ({farmers.filter(f => f.satellite_status === 'compliant').length})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-red-500 border-2 border-white shadow"></div>
            <span>Risk Detected ({farmers.filter(f => f.satellite_status === 'risk').length})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-yellow-500 border-2 border-white shadow"></div>
            <span>Pending ({farmers.filter(f => f.satellite_status === 'pending').length})</span>
          </div>
        </div>
      </div>
    </div>
  );
}