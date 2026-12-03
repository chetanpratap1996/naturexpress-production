'use client';

import { use, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { runPortBlockSimulation } from '@/lib/eudrVerificationEngine';
import { computeAuditSha256, downloadAuditDossierPDF } from '@/lib/auditDossierGenerator';
import { isPlotEudrGeometryValid, type EUDRGeometry } from '@/lib/geojsonUtils';

const FarmerMap = dynamic(() => import('@/components/FarmerMap'), { ssr: false });

interface PassportData {
  reference_number: string;
  status: string;
  hs_code: string;
  net_mass_kg: number;
  invoice_number: string | null;
  buyer_name: string;
  buyer_country: string;
  created_at: string;
  xml_content: string | null;
  operator: {
    company_name: string;
    location: string;
    eori: string | null;
  };
  farmers: Array<{
    id: string;
    farmer_name: string;
    village: string | null;
    district: string | null;
    state: string | null;
    gps_latitude: number;
    gps_longitude: number;
    land_area_hectares: number;
    satellite_status: string;
    deforestation_detected: boolean;
    satellite_checked_at: string | null;
    geometry_geojson?: { type: string; coordinates: unknown } | null;
    crop_type: string | null;
  }>;
  geojson: unknown;
}

export default function EUDRPassportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<PassportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/passport/${encodeURIComponent(token)}`)
      .then(r => r.json())
      .then(json => {
        if (json.error) setError(json.error);
        else setData(json.passport);
      })
      .catch(() => setError('Failed to load EUDR Passport'))
      .finally(() => setLoading(false));
  }, [token]);

  function downloadFile(content: string, filename: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8faff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter,system-ui,sans-serif' }}>
        <p style={{ color: '#64748b', fontSize: 14 }}>Verifying EUDR Compliance Passport…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8faff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter,system-ui,sans-serif', padding: 24 }}>
        <div style={{ background: '#fff', border: '1px solid #fecaca', borderRadius: 16, padding: 32, maxWidth: 420, textAlign: 'center' }}>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: '#b91c1c', margin: '0 0 8px' }}>Passport Not Found</h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>{error || 'Invalid or expired EUDR verification link.'}</p>
        </div>
      </div>
    );
  }

  const totalArea = data.farmers.reduce((s, f) => s + Number(f.land_area_hectares || 0), 0);
  const compliantCount = data.farmers.filter(
    f => f.satellite_status === 'compliant' && !f.deforestation_detected &&
      isPlotEudrGeometryValid({
        land_area_hectares: f.land_area_hectares,
        gps_latitude: f.gps_latitude,
        gps_longitude: f.gps_longitude,
        geometry_geojson: (f.geometry_geojson as EUDRGeometry | null) ?? null,
      }).valid
  ).length;
  const allCompliant = data.farmers.length > 0 && compliantCount === data.farmers.length;

  return (
    <div style={{ minHeight: '100vh', background: '#f8faff', fontFamily: 'Inter,system-ui,sans-serif', padding: '28px 20px' }}>
      <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Header */}
        <div style={{ background: 'linear-gradient(120deg,#0f172a,#1e3a8a,#1d4ed8)', borderRadius: 18, padding: '26px 28px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: allCompliant ? 'rgba(34,197,94,0.2)' : 'rgba(251,191,36,0.2)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 99, padding: '4px 12px', fontSize: 11, fontWeight: 700, marginBottom: 10 }}>
              {allCompliant ? '✓ EUDR DEFORESTATION-FREE VERIFIED' : '⚠ PENDING VERIFICATION'}
            </div>
            <h1 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 800 }}>EUDR Compliance Passport</h1>
            <p style={{ margin: 0, fontSize: 13, color: '#bfdbfe' }}>
              Ref: {data.reference_number} · HS {data.hs_code} · {data.net_mass_kg.toLocaleString()} kg → {data.buyer_country}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={() => downloadFile(JSON.stringify(data.geojson, null, 2), `${data.reference_number}_TRACES.geojson`, 'application/geo+json')}
              style={{ padding: '10px 16px', borderRadius: 10, border: 'none', background: '#fff', color: '#1a56db', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
            >
              Download TRACES GeoJSON
            </button>
            {data.xml_content && (
              <button
                onClick={() => downloadFile(data.xml_content!, `${data.reference_number}_DDS.xml`, 'application/xml')}
                style={{ padding: '10px 16px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.1)', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
              >
                Download DDS XML
              </button>
            )}
            <button
              onClick={async () => {
                const payload = JSON.stringify({ ref: data.reference_number, hs: data.hs_code, geo: data.geojson });
                const sha256Hash = await computeAuditSha256(payload);
                const simulation = runPortBlockSimulation({
                  originCountry: 'IN',
                  hsCode: data.hs_code,
                  netMassKg: data.net_mass_kg,
                  plots: data.farmers.map((f) => ({
                    ...f,
                    geometry_geojson: (f.geometry_geojson as EUDRGeometry | null | undefined) ?? null,
                  })),
                });
                downloadAuditDossierPDF({
                  referenceNumber: data.reference_number,
                  hsCode: data.hs_code,
                  netMassKg: data.net_mass_kg,
                  exporterName: data.operator.company_name,
                  exporterLocation: data.operator.location,
                  exporterEori: data.operator.eori,
                  buyerName: data.buyer_name,
                  buyerCountry: data.buyer_country,
                  createdAt: data.created_at,
                  sha256Hash,
                  simulation,
                  farmers: data.farmers,
                });
              }}
              style={{ padding: '10px 16px', borderRadius: 10, border: '1px solid #4ade80', background: '#16a34a', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
            >
              Download Audit Dossier (PDF)
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12 }}>
          {[
            { label: 'Exporter / Operator', val: data.operator.company_name, sub: data.operator.eori ? `EORI: ${data.operator.eori}` : data.operator.location },
            { label: 'EU Buyer', val: data.buyer_name, sub: data.buyer_country },
            { label: 'Verified Plots', val: `${compliantCount} / ${data.farmers.length}`, sub: `${totalArea.toFixed(2)} ha total area` },
            { label: 'Origin Risk Tier', val: 'India — Low Risk', sub: 'Article 13 Simplified Due Diligence (Reg 2025/1093)' },
          ].map(c => (
            <div key={c.label} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '16px 18px' }}>
              <p style={{ margin: '0 0 4px', fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>{c.label}</p>
              <p style={{ margin: '0 0 2px', fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{c.val}</p>
              <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>{c.sub}</p>
            </div>
          ))}
        </div>

        {/* 6-Gate Port Readiness Summary */}
        {(() => {
          const sim = runPortBlockSimulation({
            originCountry: 'IN',
            hsCode: data.hs_code,
            netMassKg: data.net_mass_kg,
            plots: data.farmers.map((f) => ({
              ...f,
              geometry_geojson: (f.geometry_geojson as EUDRGeometry | null | undefined) ?? null,
            })),
          });
          return (
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '16px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>EUDR 6-Gate Compliance Verification ({sim.score}%)</h2>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: sim.readyForPort ? '#dcfce7' : '#fef3c7', color: sim.readyForPort ? '#15803d' : '#b45309' }}>
                  {sim.readyForPort ? '✓ Ready for EU TRACES NT Filing' : 'Review Required'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 10 }}>
                {sim.gates.map((g) => (
                  <div key={g.id} style={{ padding: '10px 12px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: g.passed ? '#15803d' : '#b45309', marginBottom: 3 }}>
                      {g.passed ? '✓' : '!'} {g.label}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.4 }}>{g.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Map */}
        {data.farmers.length > 0 && (
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9' }}>
              <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Production Plot Geolocation Map</h2>
            </div>
            <FarmerMap farmers={data.farmers} height={360} selectedFarmerId={null} onFarmerClick={() => {}} />
          </div>
        )}

        {/* Plot table */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9' }}>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Plot-Level Traceability Ledger</h2>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                  <th style={{ padding: '10px 16px' }}>Producer</th>
                  <th style={{ padding: '10px 16px' }}>Location</th>
                  <th style={{ padding: '10px 16px' }}>Area (ha)</th>
                  <th style={{ padding: '10px 16px' }}>Geometry</th>
                  <th style={{ padding: '10px 16px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.farmers.map(f => (
                  <tr key={f.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 16px', fontWeight: 600, color: '#0f172a' }}>{f.farmer_name}</td>
                    <td style={{ padding: '10px 16px', color: '#64748b' }}>{[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}</td>
                    <td style={{ padding: '10px 16px', color: '#0f172a' }}>{Number(f.land_area_hectares).toFixed(2)} ha</td>
                    <td style={{ padding: '10px 16px', color: '#64748b' }}>{f.geometry_geojson?.type === 'Polygon' ? 'Polygon (RFC 7946)' : 'Point'}</td>
                    <td style={{ padding: '10px 16px' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 700, background: f.satellite_status === 'compliant' ? '#dcfce7' : '#fee2e2', color: f.satellite_status === 'compliant' ? '#15803d' : '#b91c1c' }}>
                        {f.satellite_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
