'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { runPortBlockSimulation } from '@/lib/eudrVerificationEngine';
import { computeAuditSha256, downloadAuditDossierPDF } from '@/lib/auditDossierGenerator';
import {
  isPlotEudrGeometryValid,
  validateGeoJsonForTraces,
  type EUDRGeometry,
} from '@/lib/geojsonUtils';
import { COMMODITY_COMPLIANCE_NOTES, inferCommodityFromHsCode } from '@/lib/eudrCatalog';
import { generatePassportQrDataUrl } from '@/lib/passportQr';
import { generateGs1EudrJsonLd } from '@/lib/gs1JsonLd';
import { buildPassportAttribution } from '@/lib/passportAttribution';

const FarmerMap = dynamic(() => import('@/components/FarmerMap'), { ssr: false });

export interface PassportSatelliteEvidence {
  isIllustrative?: boolean;
  baselineDate?: string | null;
  acquisitionDate?: string | null;
  sceneId?: string | null;
  cloudCoverPct?: number | null;
  ndvi2020?: number | null;
  ndviCurrent?: number | null;
  sarVhDeltaDb?: number | null;
  falsePositiveMitigated?: boolean;
  mitigationReason?: string;
  agroforestryLikely?: boolean;
  reviewOutcome?: string;
  protectedAreaOverlap?: {
    flagged?: boolean;
    zoneName?: string;
    source?: 'postgis_wdpa' | 'heuristic_bbox';
  };
}

export interface PassportTraceabilityStage {
  stage: string;
  qtyLabel: string;
  ref: string;
}

export interface PassportLegalityRecord {
  category: string;
  documentType: string;
  authority: string;
  status: 'verified' | 'pending_review' | 'missing';
  note: string;
}

export interface PassportData {
  is_demo_preview?: boolean;
  reference_number: string;
  traces_reference_number?: string | null;
  status: string;
  lifecycle_status?: string;
  version?: string;
  hs_code: string;
  commodity?: string;
  harvest_period?: string | null;
  country_risk_checked_at?: string | null;
  net_mass_kg: number;
  invoice_number: string | null;
  buyer_name: string;
  buyer_country: string;
  created_at: string;
  xml_content: string | null;
  xml_kind?: 'handoff_summary' | 'dds_xml';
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
    harvest_period?: string | null;
    legality_status?: string | null;
    original_geometry_note?: string | null;
    geometry_geojson?: { type: string; coordinates: unknown } | null;
    crop_type: string | null;
    satellite_evidence?: PassportSatelliteEvidence | null;
  }>;
  geojson: unknown;
  audit_seal?: {
    sha256Hash: string;
    sealedAt: string;
    retentionUntil: string;
    regulation: string;
    plotCount: number;
  } | null;
  traceability_chain?: {
    coveragePct: number;
    linkedPlotsCount: number;
    unverifiedMixedKg: number;
    stages: PassportTraceabilityStage[];
  } | null;
  legality_evidence?: PassportLegalityRecord[] | null;
}

export interface PassportBrandOverride {
  name: string;
  logoUrl?: string;
  primary: string;      // e.g. '#0B2545'
  accent: string;       // e.g. '#0E7C7B'
  accentTint?: string;
  accentBorder?: string;
  topHairline?: string;
  canvas?: string;
  isWhiteLabel?: boolean;
  hideDemoUpsell?: boolean;
  sampleNotice?: string;
  originCountryCode?: string;
  originLabel?: string;
  massBalanceSubtitle?: string;
  backHref?: string;
  backLabel?: string;
}

type EvidenceTab = 'plots' | 'satellite' | 'legality' | 'preflight';

function formatReviewOutcome(outcome?: string): string {
  switch (outcome) {
    case 'no_change_detected_sample':
      return 'No change detected (illustrative)';
    case 'no_change_detected':
      return 'No post-2020 change detected';
    case 'potential_change_detected':
      return 'Potential change — human review required';
    case 'insufficient_imagery':
      return 'Insufficient cloud-free imagery';
    default:
      return 'Pending satellite verification';
  }
}

function ScoreRing({ score, accent, label }: { score: number; accent: string; label: string }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = c - (clamped / 100) * c;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <svg width={60} height={60} viewBox="0 0 60 60" aria-label={`${label}: ${clamped}%`} style={{ flexShrink: 0 }}>
        <circle cx={30} cy={30} r={r} fill="none" stroke="#e2e8f0" strokeWidth={5.5} />
        <circle
          cx={30}
          cy={30}
          r={r}
          fill="none"
          stroke={accent}
          strokeWidth={5.5}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform="rotate(-90 30 30)"
          style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
        <text
          x={30}
          y={34}
          textAnchor="middle"
          fontSize={13}
          fontWeight={800}
          fill="#0f172a"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {clamped}%
        </text>
      </svg>
      <div>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
        <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>
          {clamped === 100 ? 'Complete' : clamped >= 80 ? 'Core Ready' : 'Action Needed'}
        </div>
      </div>
    </div>
  );
}

function NdviBar({ ndvi2020, ndviCurrent, primaryColor }: { ndvi2020: number; ndviCurrent: number; primaryColor: string }) {
  const delta = ndviCurrent - ndvi2020;
  const stable = delta > -0.15;
  return (
    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, fontSize: 11 }}>
        <span style={{ fontWeight: 700, color: '#334155' }}>Canopy NDVI Stability (Dec 2020 → Current)</span>
        <span style={{ fontWeight: 700, color: stable ? '#15803d' : '#b45309', fontVariantNumeric: 'tabular-nums' }}>
          {delta >= 0 ? '+' : ''}{delta.toFixed(2)} {stable ? '· Stable' : '· Review'}
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {[
          { label: 'Dec 2020 Baseline', val: ndvi2020, color: primaryColor },
          { label: 'Latest Observation', val: ndviCurrent, color: stable ? '#16a34a' : '#d97706' },
        ].map(row => (
          <div key={row.label} style={{ display: 'grid', gridTemplateColumns: '118px 1fr 38px', alignItems: 'center', gap: 8, fontSize: 11 }}>
            <span style={{ color: '#64748b' }}>{row.label}</span>
            <div style={{ height: 8, borderRadius: 99, background: '#e2e8f0', overflow: 'hidden' }}>
              <div style={{ width: `${Math.max(4, Math.min(100, row.val * 100))}%`, height: '100%', background: row.color, borderRadius: 99, transition: 'width 0.6s ease' }} />
            </div>
            <strong style={{ textAlign: 'right', color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>{row.val.toFixed(2)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PassportView({
  data,
  token,
  brand,
  initialWhiteLabelBrand,
  initialWhiteLabelAccent,
}: {
  data: PassportData;
  token: string;
  brand?: PassportBrandOverride;
  initialWhiteLabelBrand?: string | null;
  initialWhiteLabelAccent?: string | null;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [selectedFarmerId, setSelectedFarmerId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<EvidenceTab>('plots');
  const [copiedKey, setCopiedKey] = useState<'link' | 'hash' | 'geojson' | null>(null);
  const [showRawGeoJson, setShowRawGeoJson] = useState(false);
  const [moreExportsOpen, setMoreExportsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    generatePassportQrDataUrl(window.location.href, 260)
      .then(setQrDataUrl)
      .catch(() => {});
  }, [token]);

  const geojsonReport = useMemo(() => {
    if (!data?.geojson || typeof data.geojson !== 'object') return null;
    try {
      const fc = data.geojson as {
        type: 'FeatureCollection';
        features: Array<{ type?: string; properties?: Record<string, unknown>; geometry?: EUDRGeometry | null }>;
      };
      if (fc.type !== 'FeatureCollection' || !Array.isArray(fc.features)) return null;
      return validateGeoJsonForTraces(fc);
    } catch {
      return null;
    }
  }, [data?.geojson]);

  function downloadFile(content: string, filename: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function copyText(text: string, key: 'link' | 'hash' | 'geojson') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      /* ignore clipboard denial */
    }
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

  const isDemo = Boolean(data.is_demo_preview);
  const isWhiteLabel = Boolean(brand?.isWhiteLabel || brand?.name || initialWhiteLabelBrand);
  const hideDemoUpsell = Boolean(brand?.hideDemoUpsell);
  const hasTracesFiling = Boolean(data.traces_reference_number);
  const displayBrand = brand?.name || initialWhiteLabelBrand || data.operator.company_name;

  const primaryColor = brand?.primary || initialWhiteLabelAccent || '#0f4c3a';
  const accentColor = brand?.accent || initialWhiteLabelAccent || '#0f4c3a';
  const accentTint = brand?.accentTint || (brand ? '#E6F4F4' : '#eaf2ee');
  const accentBorder = brand?.accentBorder || (brand ? '#B3DFDE' : '#cce0d6');
  const canvasBg = brand?.canvas || '#f5f5f0';

  const headerBg = brand
    ? `linear-gradient(135deg, ${brand.primary} 0%, ${brand.primary} 52%, ${brand.accent} 100%)`
    : initialWhiteLabelAccent
      ? `linear-gradient(135deg, #07120e 0%, ${initialWhiteLabelAccent} 100%)`
      : 'linear-gradient(135deg, #07120e 0%, #0b241b 55%, #0f382a 100%)';

  const topHairline = brand?.topHairline
    || (brand
      ? `linear-gradient(90deg, ${brand.accent} 0%, #38BDF8 45%, #d4af37 82%, ${brand.accent} 100%)`
      : 'linear-gradient(90deg, #15803d 0%, #4ade80 35%, #d4af37 72%, #15803d 100%)');

  const originCountryCode = brand?.originCountryCode || 'IN';
  const originLabel = brand?.originLabel || 'India · Low Risk (Art. 13)';

  const simulation = runPortBlockSimulation({
    originCountry: originCountryCode,
    hsCode: data.hs_code,
    netMassKg: data.net_mass_kg,
    plots: data.farmers.map((f) => ({
      ...f,
      geometry_geojson: (f.geometry_geojson as EUDRGeometry | null | undefined) ?? null,
    })),
  });

  const isAllGatesPassed = simulation.score === 100;
  const heroBadge = isDemo
    ? { text: 'SAMPLE PREVIEW · ILLUSTRATIVE DATA', dot: '#60a5fa', bg: 'rgba(96,165,250,0.16)', border: 'rgba(147,197,253,0.4)', color: '#dbeafe' }
    : hasTracesFiling && isAllGatesPassed
      ? { text: 'DDS FILED · SCREENED EVIDENCE RECORD', dot: '#4ade80', bg: 'rgba(34,197,94,0.18)', border: 'rgba(134,239,172,0.45)', color: '#dcfce7' }
      : simulation.readyForPort
        ? { text: 'SCREENED · READY FOR EU BUYER REVIEW', dot: '#4ade80', bg: 'rgba(34,197,94,0.15)', border: 'rgba(134,239,172,0.35)', color: '#dcfce7' }
        : { text: 'REVIEW REQUIRED · EXCEPTIONS OPEN', dot: '#fbbf24', bg: 'rgba(251,191,36,0.18)', border: 'rgba(253,230,138,0.4)', color: '#fef3c7' };

  const commodity = data.commodity || inferCommodityFromHsCode(data.hs_code);
  const commodityNote = commodity === 'Unknown' ? undefined : COMMODITY_COMPLIANCE_NOTES[commodity as keyof typeof COMMODITY_COMPLIANCE_NOTES];
  const xmlLabel = data.xml_kind === 'handoff_summary' ? 'Handoff Summary XML' : 'DDS XML';
  const createdDateLabel = new Date(data.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const coveragePct = data.traceability_chain?.coveragePct ?? (data.farmers.length > 0 ? 100 : 0);
  const legalityGate = simulation.gates.find(g => g.id === 'legality_vault');
  const rawGeoJsonPretty = JSON.stringify(data.geojson, null, 2);

  async function handleDownloadPdf() {
    const payload = JSON.stringify({ ref: data.reference_number, hs: data.hs_code, geo: data.geojson });
    const sha256Hash = data.audit_seal?.sha256Hash || await computeAuditSha256(payload);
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
      isWhiteLabel,
      isDemoPreview: isDemo,
    });
  }

  function handleDownloadGs1() {
    const jsonLd = generateGs1EudrJsonLd({
      shipmentId: data.reference_number,
      internalReferenceNumber: data.reference_number,
      tracesReferenceNumber: data.traces_reference_number,
      companyName: displayBrand,
      operatorEori: data.operator.eori,
      productType: commodity === 'Unknown' ? 'EUDR Commodity' : commodity,
      hsCode: data.hs_code,
      netWeightKg: data.net_mass_kg,
      originCountry: originCountryCode,
      destinationCountry: data.buyer_country,
      passportUrl: typeof window !== 'undefined' ? window.location.href : `https://eudr.naturexpress.in/passport/${token}`,
      isWhiteLabel,
      isDemoPreview: isDemo,
      plots: data.farmers.map((f) => ({
        farmer_name: f.farmer_name,
        land_area_hectares: Number(f.land_area_hectares || 0),
        satellite_status: f.satellite_status,
        geometry: (f.geometry_geojson as EUDRGeometry) || {
          type: 'Point',
          coordinates: [Number(f.gps_longitude), Number(f.gps_latitude)],
        },
      })),
    });
    downloadFile(JSON.stringify(jsonLd, null, 2), `${data.reference_number}_GS1_EUDR.jsonld`, 'application/ld+json');
  }

  const stageYieldBadges = ['WGS 84', 'Harvest', 'Segregated', 'Verified', 'Export Ready'];
  const primaryBtnBg = brand ? brand.accent : '#16a34a';
  const primaryBtnBorder = brand ? brand.accentBorder || '#5EEAD4' : '#4ade80';

  return (
    <div style={{ minHeight: brand ? 'auto' : '100dvh', background: canvasBg, fontFamily: 'var(--font-inter, Inter), system-ui, sans-serif', padding: brand ? '20px 20px 36px' : '24px 16px 48px', color: '#0f172a' }}>
      <div className="nx-fade-in" style={{ maxWidth: 1040, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {brand?.backHref && (
          <div className="nx-no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <a
              href={brand.backHref}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                fontWeight: 700,
                color: primaryColor,
                textDecoration: 'none',
                padding: '6px 12px',
                borderRadius: 8,
                background: '#fff',
                border: '1px solid #d5dfe8',
              }}
            >
              {brand.backLabel || '← Back to Preview'}
            </a>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>
              EU Buyer Compliance Passport · White-Label Preview
            </span>
          </div>
        )}

        {/* ── Institutional Masthead ── */}
        <header
          style={{
            position: 'relative',
            background: headerBg,
            borderRadius: 20,
            overflow: 'hidden',
            color: '#fff',
            boxShadow: '0 18px 45px rgba(7, 18, 14, 0.18)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
              pointerEvents: 'none',
            }}
          />
          <div style={{ height: 3, background: topHairline }} />

          <div style={{ position: 'relative', padding: '26px 26px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20 }}>
            <div style={{ flex: '1 1 420px' }}>
              {brand?.logoUrl && (
                <div style={{ display: 'inline-flex', alignItems: 'center', background: '#fff', borderRadius: 10, padding: '6px 12px', marginBottom: 12, boxShadow: '0 4px 14px rgba(0,0,0,0.18)' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={brand.logoUrl} alt={displayBrand} style={{ height: 30, width: 'auto', display: 'block', objectFit: 'contain' }} />
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
                <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#d4af37' }}>
                  {isWhiteLabel ? `${displayBrand} · EUDR Compliance Passport` : 'NatureXpress · EUDR Evidence Dossier'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: heroBadge.bg, border: `1px solid ${heroBadge.border}`, color: heroBadge.color, borderRadius: 99, padding: '3px 11px', fontSize: 10.5, fontWeight: 700, letterSpacing: '0.03em' }}>
                  <span style={{ width: 6, height: 6, borderRadius: 99, background: heroBadge.dot }} />
                  {heroBadge.text}
                </span>
              </div>

              <h1 style={{ margin: '0 0 8px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 4vw, 30px)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.18 }}>
                {displayBrand}
              </h1>
              <p style={{ margin: 0, fontSize: 13.5, color: 'rgba(255,255,255,0.8)', lineHeight: 1.5 }}>
                Traceability &amp; Due-Diligence Passport · <strong style={{ color: '#fff' }}>{commodity}</strong> Export Consignment to <strong style={{ color: '#fff' }}>{data.buyer_name} ({data.buyer_country})</strong>
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(125px, 100%), 1fr))', gap: 10, marginTop: 18, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.14)' }}>
                {[
                  { k: 'Passport ID', v: data.reference_number },
                  { k: 'HS / CN Code', v: data.hs_code },
                  { k: 'Net Consignment', v: `${data.net_mass_kg.toLocaleString()} kg` },
                  { k: 'Version · Issued', v: `v${data.version || '1.0'} · ${createdDateLabel}` },
                ].map(item => (
                  <div key={item.k}>
                    <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'rgba(255,255,255,0.52)', marginBottom: 2 }}>{item.k}</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#f8fafc', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontVariantNumeric: 'tabular-nums' }}>{item.v}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="nx-qr-seal" style={{ background: '#fff', color: '#0f172a', borderRadius: 14, padding: '12px 12px 10px', textAlign: 'center', width: 118, flexShrink: 0, boxShadow: '0 8px 24px rgba(0,0,0,0.28)' }}>
              {qrDataUrl ? (
                <a href={qrDataUrl} download={`${data.reference_number}_PASSPORT_QR.png`} title="Download scannable QR code" style={{ display: 'block', lineHeight: 0 }}>
                  <img src={qrDataUrl} alt="Passport QR Seal" width={94} height={94} style={{ display: 'block', margin: '0 auto', borderRadius: 6 }} />
                </a>
              ) : (
                <div style={{ width: 94, height: 94, margin: '0 auto', background: '#f1f5f9', borderRadius: 6 }} />
              )}
              <div style={{ fontSize: 9, fontWeight: 800, color: primaryColor, letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 6 }}>Scan to Verify</div>
              <div style={{ fontSize: 8.5, color: '#64748b', marginTop: 1 }}>PNG · Bag Label</div>
            </div>
          </div>

          <div className="nx-no-print" style={{ position: 'relative', background: 'rgba(0,0,0,0.24)', borderTop: '1px solid rgba(255,255,255,0.1)', padding: '12px 26px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleDownloadPdf}
                style={{ padding: '9px 16px', borderRadius: 10, border: `1px solid ${primaryBtnBorder}`, background: primaryBtnBg, color: '#fff', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 10px rgba(0,0,0,0.2)' }}
              >
                Download Audit Dossier (PDF)
              </button>
              <button
                type="button"
                onClick={() => downloadFile(rawGeoJsonPretty, `${data.reference_number}_TRACES.geojson`, 'application/geo+json')}
                style={{ padding: '9px 15px', borderRadius: 10, border: 'none', background: '#fff', color: primaryColor, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
              >
                TRACES GeoJSON
              </button>
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setMoreExportsOpen(v => !v)}
                  style={{ padding: '9px 13px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  More Formats ▾
                </button>
                {moreExportsOpen && (
                  <div style={{ position: 'absolute', left: 0, top: 'calc(100% + 6px)', zIndex: 40, background: '#fff', border: '1px solid #cbd5e1', borderRadius: 12, padding: 6, minWidth: 205, boxShadow: '0 14px 36px rgba(15,23,42,0.18)', display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <button type="button" onClick={() => { handleDownloadGs1(); setMoreExportsOpen(false); }} style={menuBtnStyle}>GS1 Digital Link (JSON-LD)</button>
                    {data.xml_content && (
                      <button type="button" onClick={() => { downloadFile(data.xml_content!, `${data.reference_number}_HANDOFF.xml`, 'application/xml'); setMoreExportsOpen(false); }} style={menuBtnStyle}>{xmlLabel}</button>
                    )}
                    <button type="button" onClick={() => { downloadFile(JSON.stringify(data, null, 2), `${data.reference_number}_EVIDENCE_BUNDLE.json`, 'application/json'); setMoreExportsOpen(false); }} style={menuBtnStyle}>Full Evidence Bundle (JSON)</button>
                    <button type="button" onClick={() => { setMoreExportsOpen(false); window.print(); }} style={menuBtnStyle}>Print Executive A4 View</button>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => typeof window !== 'undefined' && copyText(window.location.href, 'link')}
              style={{ padding: '8px 13px', borderRadius: 9, border: '1px solid rgba(255,255,255,0.24)', background: 'transparent', color: '#e2e8f0', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
            >
              {copiedKey === 'link' ? '✓ Share Link Copied' : 'Copy Buyer Link'}
            </button>
          </div>
        </header>

        {/* ── Honest Context Notices ── */}
        {isDemo && (
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 14, padding: '11px 18px', fontSize: 12.5, color: '#1e3a8a', lineHeight: 1.55 }}>
            <strong>SAMPLE PREVIEW:</strong>{' '}
            {brand?.sampleNotice || 'Illustrative Karnataka shade-grown coffee coordinates & layout for walkthroughs — not a live compliance filing or EU-issued certificate. Run live Sentinel-2 + Sentinel-1 SAR screening on your own farm plots in NatureXpress.'}
          </div>
        )}

        <div style={{ background: hasTracesFiling ? '#f0fdf4' : '#fffbeb', border: `1px solid ${hasTracesFiling ? '#bbf7d0' : '#fde68a'}`, borderRadius: 14, padding: '12px 18px', fontSize: 12.5, color: hasTracesFiling ? '#166534' : '#92400e', lineHeight: 1.55 }}>
          {hasTracesFiling ? (
            <>
              <strong>EU TRACES-NT DDS Filed:</strong> Reference <code>{data.traces_reference_number}</code> is attached. Downstream EU operators can reference this DDS number directly.
            </>
          ) : (
            <>
              <strong>EU Buyer Handoff Passport (Not an EU-Issued Certificate):</strong> Under Regulation (EU) 2023/1115 (amended by Reg. 2025/2650), only an EU-established Operator submits the official DDS in TRACES NT. Upload <strong>RFC 7946 GeoJSON</strong> directly in the TRACES NT portal (XML is reserved for automated V4 SOAP API integrations).
            </>
          )}
        </div>

        {/* ── 30-Second Buyer Verdict Card ── */}
        <section style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 18, padding: '18px 22px', boxShadow: '0 2px 12px rgba(15,23,42,0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, color: accentColor, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 2 }}>
                30-Second Buyer Verdict
              </div>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                Due-Diligence Readiness Snapshot
              </h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
              <ScoreRing score={coveragePct} accent={primaryColor} label="Mass Traced" />
              <ScoreRing score={simulation.score} accent={isAllGatesPassed ? accentColor : '#d97706'} label="6-Gate Score" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(210px, 100%), 1fr))', gap: 10 }}>
            {[
              {
                pillar: 'Geolocation (Art. 9)',
                val: `${compliantCount}/${data.farmers.length} Valid Plots`,
                sub: `${totalArea.toFixed(2)} ha · 6-dec WGS 84 · >4 ha polygon`,
                ok: compliantCount === data.farmers.length && data.farmers.length > 0,
              },
              {
                pillar: 'Cutoff (Dec 31, 2020)',
                val: isDemo ? (compliantCount === data.farmers.length ? 'Illustrative: Clear' : 'Illustrative: Review') : compliantCount === data.farmers.length ? 'No Change Detected' : 'Review Required',
                sub: 'Sentinel-2 optical + Sentinel-1 SAR',
                ok: compliantCount === data.farmers.length && data.farmers.length > 0,
              },
              {
                pillar: 'Zero-Mixing & Mass',
                val: `${data.net_mass_kg.toLocaleString()} kg Linked`,
                sub: `${data.traceability_chain?.unverifiedMixedKg ?? 0} kg unverified mixed · ${commodity}`,
                ok: simulation.massBalance.passed,
              },
              {
                pillar: 'Origin & Legality',
                val: originLabel,
                sub: legalityGate?.passed ? 'Legality evidence attached' : `Checked ${data.country_risk_checked_at || '—'} · Review items open`,
                ok: Boolean(legalityGate?.passed),
              },
            ].map(p => (
              <div key={p.pillar} style={{ border: `1px solid ${p.ok ? '#bbf7d0' : '#fde68a'}`, background: p.ok ? '#f0fdf4' : '#fffbeb', borderRadius: 12, padding: '11px 13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: p.ok ? '#166534' : '#92400e', marginBottom: 4 }}>
                  <span>{p.pillar}</span>
                  <span>{p.ok ? '✓' : '!'}</span>
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', fontVariantNumeric: 'tabular-nums', marginBottom: 2 }}>{p.val}</div>
                <div style={{ fontSize: 10.5, color: '#475569', lineHeight: 1.35 }}>{p.sub}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Mass-Balance Funnel Diagram ── */}
        {data.traceability_chain?.stages && data.traceability_chain.stages.length > 0 && (
          <section style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 18, padding: '18px 22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <h2 style={{ margin: 0, fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 15.5, fontWeight: 800, color: '#0f172a' }}>Shipment-to-Plot Mass-Balance Chain</h2>
                <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#64748b' }}>
                  {brand?.massBalanceSubtitle || 'Aligned with Coffee Board of India EUDR Traceability EOI (Plot → Harvest → Procurement → Processing → Export)'}
                </p>
              </div>
              <span style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: accentTint, color: accentColor, border: `1px solid ${accentBorder}` }}>
                {coveragePct}% Covered · 0 kg Mixed
              </span>
            </div>
            <div className="nx-chain-grid">
              {data.traceability_chain.stages.map((st, idx) => (
                <div key={st.stage} style={{ position: 'relative', padding: '12px 13px', borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 10, fontWeight: 800, color: primaryColor, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {idx + 1}. {st.stage}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0f172a', fontVariantNumeric: 'tabular-nums', lineHeight: 1.3 }}>{st.qtyLabel}</div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>{st.ref}</div>
                  {stageYieldBadges[idx] && (
                    <span style={{ alignSelf: 'flex-start', marginTop: 4, fontSize: 9.5, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: '#fff', border: '1px solid #cbd5e1', color: '#334155' }}>
                      {stageYieldBadges[idx]}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Layer 2: Auditor Evidence Room ── */}
        <section style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 18, overflow: 'hidden', boxShadow: '0 2px 12px rgba(15,23,42,0.03)' }}>
          <div className="nx-no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '12px 16px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc' }}>
            {([
              { id: 'plots', label: `Map & Plot Ledger (${data.farmers.length})` },
              { id: 'satellite', label: 'Satellite Proof & 2020 Baseline' },
              { id: 'legality', label: 'Legality Stream' },
              { id: 'preflight', label: 'TRACES Pre-Flight Validator' },
            ] as const).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 9,
                  border: activeTab === tab.id ? `1px solid ${primaryColor}` : '1px solid transparent',
                  background: activeTab === tab.id ? primaryColor : 'transparent',
                  color: activeTab === tab.id ? '#fff' : '#475569',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'plots' && (
            <div>
              {data.farmers.length > 0 && (
                <div>
                  <div style={{ padding: '10px 18px', fontSize: 11.5, color: '#64748b', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <span>Click any plot row below or map pin to fly directly to its WGS 84 boundary over live satellite imagery.</span>
                    {selectedFarmerId && (
                      <button
                        type="button"
                        onClick={() => setSelectedFarmerId(null)}
                        style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', color: '#334155', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                      >
                        Reset View
                      </button>
                    )}
                  </div>
                  <div style={{ padding: '0 14px 14px' }}>
                    <FarmerMap farmers={data.farmers} height={400} selectedFarmerId={selectedFarmerId} onFarmerClick={(f) => setSelectedFarmerId(f.id)} />
                  </div>
                </div>
              )}

              <div className="nx-desktop-ledger" style={{ overflowX: 'auto', borderTop: '1px solid #e2e8f0' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                      <th style={{ padding: '10px 16px' }}>Producer / Plot</th>
                      <th style={{ padding: '10px 16px' }}>Location &amp; Crop</th>
                      <th style={{ padding: '10px 16px' }}>WGS 84 (6-dec)</th>
                      <th style={{ padding: '10px 16px' }}>Area</th>
                      <th style={{ padding: '10px 16px' }}>Geometry</th>
                      <th style={{ padding: '10px 16px' }}>Screening</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.farmers.map(f => {
                      const isSel = selectedFarmerId === f.id;
                      const statusBg = f.satellite_status === 'compliant' ? '#dcfce7' : f.satellite_status === 'risk' ? '#ffedd5' : '#dbeafe';
                      const statusColor = f.satellite_status === 'compliant' ? '#15803d' : f.satellite_status === 'risk' ? '#c2410c' : '#1d4ed8';
                      return (
                        <tr key={f.id} onClick={() => setSelectedFarmerId(f.id)} style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer', background: isSel ? accentTint : 'transparent', transition: 'background 0.15s' }}>
                          <td style={{ padding: '11px 16px', fontWeight: 700, color: '#0f172a' }}>{f.farmer_name}</td>
                          <td style={{ padding: '11px 16px', color: '#64748b' }}>
                            {[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}
                            {f.crop_type ? <div style={{ fontSize: 10.5, color: accentColor, fontWeight: 600 }}>{f.crop_type}</div> : null}
                          </td>
                          <td style={{ padding: '11px 16px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 11, color: '#334155', fontVariantNumeric: 'tabular-nums' }}>
                            {Number(f.gps_latitude).toFixed(6)}, {Number(f.gps_longitude).toFixed(6)}
                          </td>
                          <td style={{ padding: '11px 16px', color: '#0f172a', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{Number(f.land_area_hectares).toFixed(2)} ha</td>
                          <td style={{ padding: '11px 16px', color: '#64748b' }}>{f.geometry_geojson?.type === 'Polygon' ? 'Polygon (RFC 7946)' : f.geometry_geojson?.type === 'MultiPolygon' ? 'MultiPolygon' : 'Point (≤4 ha)'}</td>
                          <td style={{ padding: '11px 16px' }}>
                            <span style={{ padding: '2px 9px', borderRadius: 99, fontSize: 10.5, fontWeight: 700, background: statusBg, color: statusColor }}>
                              {f.satellite_status === 'compliant' ? 'no change' : f.satellite_status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="nx-mobile-ledger" style={{ borderTop: '1px solid #e2e8f0', padding: 12, flexDirection: 'column', gap: 10 }}>
                {data.farmers.map(f => {
                  const statusBg = f.satellite_status === 'compliant' ? '#dcfce7' : f.satellite_status === 'risk' ? '#ffedd5' : '#dbeafe';
                  const statusColor = f.satellite_status === 'compliant' ? '#15803d' : f.satellite_status === 'risk' ? '#c2410c' : '#1d4ed8';
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedFarmerId(f.id)}
                      style={{ textAlign: 'left', width: '100%', background: selectedFarmerId === f.id ? accentTint : '#f8fafc', border: `1px solid ${selectedFarmerId === f.id ? accentBorder : '#e2e8f0'}`, borderRadius: 12, padding: 12, cursor: 'pointer' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 4 }}>
                        <strong style={{ fontSize: 13, color: '#0f172a' }}>{f.farmer_name}</strong>
                        <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: 10.5, fontWeight: 700, background: statusBg, color: statusColor, flexShrink: 0 }}>
                          {f.satellite_status === 'compliant' ? 'no change' : f.satellite_status}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 4 }}>{[f.village, f.district, f.state].filter(Boolean).join(', ')} · {f.crop_type || commodity}</div>
                      <div style={{ fontSize: 11, color: '#334155', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontVariantNumeric: 'tabular-nums' }}>
                        {Number(f.gps_latitude).toFixed(6)}, {Number(f.gps_longitude).toFixed(6)} · {Number(f.land_area_hectares).toFixed(2)} ha
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'satellite' && (
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 12, color: '#475569', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '11px 14px', lineHeight: 1.55 }}>
                <strong>Multi-Sensor Screening Methodology:</strong> Compares <strong>31 Dec 2020</strong> baseline imagery against recent Sentinel-2 optical NDVI and Sentinel-1 SAR backscatter to mitigate shade-pruning / seasonal leaf-drop false positives.
              </div>
              {data.farmers.map(f => {
                const ev = f.satellite_evidence;
                const badgeBg = ev?.reviewOutcome === 'potential_change_detected' ? '#ffedd5' : ev?.reviewOutcome === 'insufficient_imagery' ? '#dbeafe' : '#dcfce7';
                const badgeColor = ev?.reviewOutcome === 'potential_change_detected' ? '#9a3412' : ev?.reviewOutcome === 'insufficient_imagery' ? '#1e40af' : '#166534';
                return (
                  <div key={f.id} style={{ border: '1px solid #e2e8f0', borderRadius: 14, padding: 16, background: '#fff', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <strong style={{ fontSize: 14, color: '#0f172a' }}>{f.farmer_name}</strong>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{[f.village, f.district, f.state].filter(Boolean).join(', ')} · {Number(f.land_area_hectares).toFixed(2)} ha</div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: badgeBg, color: badgeColor }}>
                        {formatReviewOutcome(ev?.reviewOutcome)}
                      </span>
                    </div>

                    {typeof ev?.ndvi2020 === 'number' && typeof ev?.ndviCurrent === 'number' && (
                      <NdviBar ndvi2020={ev.ndvi2020} ndviCurrent={ev.ndviCurrent} primaryColor={primaryColor} />
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(155px, 100%), 1fr))', gap: 10, fontSize: 11.5, color: '#334155' }}>
                      <div><span style={{ color: '#94a3b8' }}>Baseline:</span> <strong>{ev?.baselineDate || '2020-12'}</strong></div>
                      <div><span style={{ color: '#94a3b8' }}>Latest Scene:</span> <strong>{ev?.acquisitionDate || 'Pending'}</strong></div>
                      <div><span style={{ color: '#94a3b8' }}>SAR VH Delta:</span> <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{typeof ev?.sarVhDeltaDb === 'number' ? `${ev.sarVhDeltaDb > 0 ? '+' : ''}${ev.sarVhDeltaDb} dB` : '—'}</strong></div>
                      <div><span style={{ color: '#94a3b8' }}>Cloud Cover:</span> <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{typeof ev?.cloudCoverPct === 'number' ? `${ev.cloudCoverPct}%` : '—'}</strong></div>
                      <div><span style={{ color: '#94a3b8' }}>WDPA Overlap:</span> <strong>{ev?.protectedAreaOverlap?.flagged ? 'Flagged' : 'None detected'}</strong></div>
                    </div>
                    {ev?.sceneId && (
                      <div style={{ fontSize: 10.5, color: '#64748b', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>Scene ID: {ev.sceneId}</div>
                    )}
                    {f.original_geometry_note && (
                      <div style={{ fontSize: 11.5, color: '#475569', background: '#f8fafc', padding: '7px 10px', borderRadius: 8 }}>
                        <strong>Geometry Audit:</strong> {f.original_geometry_note}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'legality' && (
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 12, color: '#475569', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '11px 14px', lineHeight: 1.55 }}>
                <strong>Separate Legality Stream (EUDR Art. 3(b) &amp; Art. 9(1)(h)):</strong> Deforestation-free screening alone does not establish legality. Local land-tenure, environmental, labour, and trade-compliance evidence must be archived alongside satellite records.
              </div>
              {(data.legality_evidence && data.legality_evidence.length > 0 ? data.legality_evidence : [
                { category: 'Land Use & Tenure Rights', documentType: 'Land Title / Revenue Record', authority: 'State / National Registry', status: 'missing' as const, note: 'No legality documents attached to this passport yet.' },
              ]).map(rec => (
                <div key={rec.category} style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 320px' }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: accentColor, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 2 }}>{rec.category}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{rec.documentType}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{rec.authority} · {rec.note}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: rec.status === 'verified' ? '#dcfce7' : rec.status === 'pending_review' ? '#fef3c7' : '#fee2e2', color: rec.status === 'verified' ? '#15803d' : rec.status === 'pending_review' ? '#b45309' : '#b91c1c', flexShrink: 0 }}>
                    {rec.status === 'verified' ? 'Verified' : rec.status === 'pending_review' ? 'Pending Review' : 'Missing'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'preflight' && (
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#0f172a' }}>Live TRACES NT GeoJSON Pre-Flight Audit</h3>
                  <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#64748b' }}>Executed directly in-browser against the RFC 7946 payload your EU buyer uploads to TRACES NT.</p>
                </div>
                {geojsonReport && (
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 11px', borderRadius: 99, background: geojsonReport.valid ? '#dcfce7' : '#fee2e2', color: geojsonReport.valid ? '#15803d' : '#b91c1c' }}>
                    {geojsonReport.valid ? '✓ Zero Blocking Errors' : `${geojsonReport.issues.length} Issue(s) Found`}
                  </span>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))', gap: 10 }}>
                {[
                  { k: 'Payload Size', v: geojsonReport ? `${(geojsonReport.byteSize / 1024).toFixed(2)} KB / 25 MB` : '—' },
                  { k: 'Coordinate Vertices', v: geojsonReport ? `${geojsonReport.vertexCount.toLocaleString()} / 1,000,000` : '—' },
                  { k: 'CRS / Axis Order', v: 'EPSG:4326 · [lng, lat]' },
                  { k: 'Features Checked', v: geojsonReport ? `${geojsonReport.featureCount} feature(s)` : '—' },
                ].map(m => (
                  <div key={m.k} style={{ padding: '10px 12px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 2 }}>{m.k}</div>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>{m.v}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setShowRawGeoJson(v => !v)} style={{ padding: '8px 13px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                  {showRawGeoJson ? 'Hide Raw GeoJSON' : 'Inspect Raw GeoJSON'}
                </button>
                <button type="button" onClick={() => copyText(rawGeoJsonPretty, 'geojson')} style={{ padding: '8px 13px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                  {copiedKey === 'geojson' ? '✓ GeoJSON Copied' : 'Copy GeoJSON'}
                </button>
              </div>

              {showRawGeoJson && (
                <pre style={{ margin: 0, background: '#071426', color: '#99f6e4', padding: 14, borderRadius: 12, fontSize: 11, lineHeight: 1.5, overflowX: 'auto', maxHeight: 320, border: `1px solid ${accentColor}` }}>
                  {rawGeoJsonPretty}
                </pre>
              )}
            </div>
          )}
        </section>

        {/* ── Compact 6-Gate + Integrity Strip ── */}
        <section style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#0f172a' }}>EUDR 6-Gate Verification Breakdown</h2>
            {commodityNote && <span style={{ fontSize: 11, color: accentColor, fontWeight: 600 }}>{commodityNote.title}</span>}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: 10, marginBottom: data.audit_seal?.sha256Hash ? 14 : 0 }}>
            {simulation.gates.map((g) => (
              <div key={g.id} style={{ padding: '10px 12px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: g.passed ? '#15803d' : '#b45309', marginBottom: 3 }}>
                  {g.passed ? '✓' : '!'} {g.label}
                </div>
                <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.4 }}>{g.detail}</div>
              </div>
            ))}
          </div>

          {data.audit_seal?.sha256Hash && (
            <div style={{ paddingTop: 12, borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ minWidth: 0, flex: '1 1 320px' }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>
                  Tamper-Evident SHA-256 Seal · Retain Until {new Date(data.audit_seal.retentionUntil).getUTCFullYear()} (EUDR Art. 12)
                </div>
                <code style={{ display: 'block', fontSize: 10.5, color: '#0f172a', wordBreak: 'break-all' }}>{data.audit_seal.sha256Hash}</code>
                <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>Proves snapshot integrity against this version; does not certify authenticity of third-party source documents.</div>
              </div>
              <button
                type="button"
                onClick={() => copyText(data.audit_seal!.sha256Hash, 'hash')}
                style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}
              >
                {copiedKey === 'hash' ? '✓ Copied' : 'Copy SHA-256'}
              </button>
            </div>
          )}
        </section>

        {/* ── Dignified Demo-Only Conversion Strip (Hidden on white-label & paid customer passports) ── */}
        {isDemo && !hideDemoUpsell && (
          <section className="nx-no-print" style={{ background: 'linear-gradient(120deg, #0d261c, #0f4c3a)', borderRadius: 16, padding: '18px 22px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#86efac', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 2 }}>Ready For Your Real Shipment?</div>
              <div style={{ fontSize: 15, fontWeight: 800, fontFamily: 'var(--font-outfit, Outfit), sans-serif' }}>Generate this exact passport on your own farm plots in minutes.</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)', marginTop: 2 }}>Start with a complimentary 5-plot satellite check — no credit card required.</div>
            </div>
            <a
              href="/signup"
              style={{ padding: '10px 18px', borderRadius: 10, background: '#fff', color: '#0f4c3a', fontSize: 12.5, fontWeight: 800, textDecoration: 'none', whiteSpace: 'nowrap' }}
            >
              Run Free 5-Plot Check →
            </a>
          </section>
        )}

        {/* ── Audit-Seal Attribution Footer ── */}
        {(() => {
          const attribution = buildPassportAttribution({
            isDemoPreview: isDemo,
            isWhiteLabel,
            hsCode: data.hs_code,
            medium: 'web',
          });
          if (!attribution.showFooter) return null;
          return (
            <footer
              data-testid="passport-attribution-footer"
              style={{ background: '#fff', border: '1px solid #e2e8f0', borderTop: `2px solid ${brand ? accentBorder : '#cbd5e1'}`, borderRadius: 14, padding: '13px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: 12, color: '#475569' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span aria-hidden="true" style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 99, background: attribution.showCta ? '#15803d' : accentColor, flexShrink: 0 }} />
                <span style={{ fontWeight: 500, color: '#334155' }}>{attribution.primaryText}</span>
              </div>
              {attribution.showCta && attribution.ctaUrl && attribution.ctaLabel && (
                <a href={attribution.ctaUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#0f4c3a', fontWeight: 700, fontSize: 12, textDecoration: 'none', borderBottom: '1px solid rgba(15, 76, 58, 0.35)', paddingBottom: 1, whiteSpace: 'nowrap' }}>
                  {attribution.ctaLabel}
                </a>
              )}
            </footer>
          );
        })()}
      </div>

      <style>{`
        .nx-fade-in { animation: nx-rise 0.45s cubic-bezier(0.16, 1, 0.3, 1) both; }
        @keyframes nx-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .nx-chain-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
        .nx-mobile-ledger { display: none; }
        @media (max-width: 820px) {
          .nx-chain-grid { grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); }
        }
        @media (max-width: 640px) {
          .nx-desktop-ledger { display: none !important; }
          .nx-mobile-ledger { display: flex !important; }
          .nx-qr-seal { display: none !important; }
        }
        @media print {
          body { background: #fff !important; }
          .nx-no-print { display: none !important; }
          header, section { box-shadow: none !important; break-inside: avoid; }
        }
      `}</style>
    </div>
  );
}

const menuBtnStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '8px 11px',
  borderRadius: 7,
  border: 'none',
  background: 'transparent',
  color: '#0f172a',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
};
