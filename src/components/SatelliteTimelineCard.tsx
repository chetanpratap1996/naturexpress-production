'use client';

import React, { useState } from 'react';
import { ArrowSquareOut, GlobeHemisphereEast } from '@phosphor-icons/react';
import { playTap } from '@/lib/microFeedback';

const YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026];

function buildYearUrl(lat: number, lng: number, year: number): string {
  const from = `${year}-10-01T00%3A00%3A00.000Z`;
  const to = `${year}-12-31T23%3A59%3A59.999Z`;
  return `https://apps.sentinel-hub.com/eo-browser/?zoom=16&lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}&themeId=DEFAULT-THEME&fromTime=${from}&toTime=${to}&layerId=1_TRUE_COLOR`;
}

/**
 * Year-by-year Sentinel-2 visual timeline scrubber (2020 -> 2026).
 * Zero-cost alternative to commercial timelapse APIs: locks every year to the exact
 * plot coordinate and cloud-minimized Q4 window matching the EUDR Dec 31, 2020 cutoff.
 */
export default function SatelliteTimelineCard({
  lat,
  lng,
  farmerName,
}: {
  lat: number;
  lng: number;
  farmerName?: string;
}) {
  const [selectedYear, setSelectedYear] = useState<number>(2020);
  const currentUrl = buildYearUrl(lat, lng, selectedYear);
  const baselineUrl = buildYearUrl(lat, lng, 2020);

  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '18px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <GlobeHemisphereEast size={18} weight="duotone" color="#0f4c3a" />
          <div>
            <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
              Year-by-Year Satellite Timeline (2020 → 2026)
            </h3>
            <p style={{ margin: '1px 0 0', fontSize: 11, color: '#64748b' }}>
              Cloud-minimized Oct–Dec Sentinel-2 10m windows · {farmerName || 'Plot'} ({lat.toFixed(5)}, {lng.toFixed(5)})
            </p>
          </div>
        </div>
        <span style={{ fontSize: 10.5, fontWeight: 700, color: selectedYear === 2020 ? '#0f4c3a' : '#475569', background: selectedYear === 2020 ? '#eaf2ee' : '#f1f5f9', padding: '3px 9px', borderRadius: 99 }}>
          {selectedYear === 2020 ? 'EUDR Cutoff Baseline' : `Year ${selectedYear}`}
        </span>
      </div>

      {/* Year Pills Scrubber */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        {YEARS.map((y) => {
          const active = y === selectedYear;
          return (
            <button
              key={y}
              type="button"
              onClick={() => { setSelectedYear(y); playTap(); }}
              style={{
                flex: '1 1 60px',
                padding: '7px 10px',
                borderRadius: 9,
                border: active ? '1.5px solid #0f4c3a' : '1px solid #cbd5e1',
                background: active ? '#0f4c3a' : '#f8fafc',
                color: active ? '#fff' : '#334155',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {y}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <a
          href={currentUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 9, background: '#0f4c3a', color: '#fff', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
        >
          Inspect {selectedYear} True-Color <ArrowSquareOut size={14} weight="bold" />
        </a>
        {selectedYear !== 2020 && (
          <a
            href={baselineUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 9, background: '#eaf2ee', color: '#0f4c3a', border: '1px solid #cce0d6', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
          >
            Compare vs. 2020 Baseline <ArrowSquareOut size={14} weight="bold" />
          </a>
        )}
      </div>
    </div>
  );
}
