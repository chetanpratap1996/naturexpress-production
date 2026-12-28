'use client';

import { use, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { runPortBlockSimulation } from '@/lib/eudrVerificationEngine';
import { computeAuditSha256, downloadAuditDossierPDF } from '@/lib/auditDossierGenerator';
import { isPlotEudrGeometryValid, type EUDRGeometry } from '@/lib/geojsonUtils';
import { COMMODITY_COMPLIANCE_NOTES, inferCommodityFromHsCode } from '@/lib/eudrCatalog';

const FarmerMap = dynamic(() => import('@/components/FarmerMap'), { ssr: false });

interface PassportData {
  is_demo_preview?: boolean;
  reference_number: string;
  traces_reference_number?: string | null;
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
  const [whiteLabelBrand] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const b = new URLSearchParams(window.location.search).get('brand')?.trim();
    return b && b.length <= 64 ? b : null;
  });
  const [whiteLabelAccent] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const acc = new URLSearchParams(window.location.search).get('accent')?.trim().replace(/^#/, '');
    return acc && /^[0-9a-fA-F]{6}$/.test(acc) ? `#${acc}` : null;
  });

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
  const displayBrand = whiteLabelBrand || data.operator.company_name;
  const hasTracesFiling = Boolean(data.traces_reference_number);
  const headerBg = whiteLabelAccent
    ? `linear-gradient(120deg, #0d1411, ${whiteLabelAccent})`
    : 'linear-gradient(120deg,#0f172a,#0f4c3a,#15803d)';

  return (
    <div style={{ minHeight: '100vh', background: '#f7f7f4', fontFamily: 'Inter,system-ui,sans-serif', padding: '24px 16px' }}>
      <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Header */}
        <div style={{ background: headerBg, borderRadius: 18, padding: '24px 24px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: allCompliant ? 'rgba(34,197,94,0.2)' : 'rgba(251,191,36,0.2)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 99, padding: '4px 12px', fontSize: 11, fontWeight: 700, marginBottom: 10 }}>
              {allCompliant ? '✓ EUDR DEFORESTATION-FREE VERIFIED' : '⚠ PENDING VERIFICATION'}
            </div>
            <h1 style={{ margin: '0 0 4px', fontSize: 'clamp(19px,4vw,24px)', fontWeight: 800 }}>
              {displayBrand} · EUDR Compliance Passport
            </h1>
            <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>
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
                  exporterName: displayBrand,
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

        {/* Sample Demo Banner (honest labeling) */}
        {data.is_demo_preview && (
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 14, padding: '12px 18px', fontSize: 12.5, color: '#1e3a8a', lineHeight: 1.5 }}>
            <strong>SAMPLE DEMO PREVIEW:</strong> Illustrative coordinates &amp; layout for live walkthroughs. Live Copernicus/Sentinel-2 verification runs on your own coordinates after CDSE OAuth setup. All downloads (GeoJSON, DDS XML, PDF) generate real valid files.
          </div>
        )}

        {/* EU TRACES-NT Honest Handoff Notice */}
        <div style={{ background: hasTracesFiling ? '#f0fdf4' : '#fffbeb', border: `1px solid ${hasTracesFiling ? '#bbf7d0' : '#fde68a'}`, borderRadius: 14, padding: '14px 18px', fontSize: 12.5, color: hasTracesFiling ? '#166534' : '#92400e', lineHeight: 1.55 }}>
          {hasTracesFiling ? (
            <>
              <strong>EU TRACES-NT DDS Filed:</strong> Reference <code>{data.traces_reference_number}</code> is attached. Downstream EU operators can reference this DDS number directly in their EU submission.
            </>
          ) : (
            <>
              <strong>EU Buyer Handoff Passport (No Direct Non-EU Filing):</strong> Under EU Regulation 2023/1115, only an EU-established Operator/Importer with EU entity credentials can submit directly into TRACES-NT. Download the <strong>RFC 7946 GeoJSON</strong>, <strong>DDS XML</strong>, and <strong>Audit Dossier PDF</strong> above to hand off directly to your EU buyer ({data.buyer_name}).
            </>
          )}
        </div>

        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12 }}>
          {[
            { label: 'Exporter / Supplier', val: displayBrand, sub: data.operator.eori ? `EORI: ${data.operator.eori}` : `${data.operator.location} · Buyer Handoff` },
            { label: 'EU Buyer', val: data.buyer_name, sub: data.buyer_country },
            { label: 'Verified Plots', val: `${compliantCount} / ${data.farmers.length}`, sub: `${totalArea.toFixed(2)} ha total area` },
            { label: 'Origin Risk Tier', val: 'India — Low Risk', sub: 'Art. 13 Simplified (Reg. 2025/1093) — Zero data waived' },
          ].map(c => (
            <div key={c.label} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '16px 18px' }}>
              <p style={{ margin: '0 0 4px', fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>{c.label}</p>
              <p style={{ margin: '0 0 2px', fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{c.val}</p>
              <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>{c.sub}</p>
            </div>
          ))}
        </div>

        {/* Commodity-Specific Regulatory Note */}
        {(() => {
          const commodity = inferCommodityFromHsCode(data.hs_code);
          const note = commodity === 'Unknown' ? undefined : COMMODITY_COMPLIANCE_NOTES[commodity];
          if (!note) return null;
          return (
            <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 14, padding: '12px 18px', fontSize: 12, color: '#334155', lineHeight: 1.55 }}>
              <strong style={{ color: '#0f4c3a' }}>{note.title}:</strong> {note.keyRule}{' '}
              <span style={{ color: '#64748b' }}>({note.deadlineNote} {note.dataRequirement})</span>
            </div>
          );
        })()}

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
                  {sim.readyForPort
                    ? hasTracesFiling
                      ? '✓ Ready for EU TRACES-NT Filing'
                      : '✓ Ready for EU Buyer TRACES-NT Handoff'
                    : 'Review Required'}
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
