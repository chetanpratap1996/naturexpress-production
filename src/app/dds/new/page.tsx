'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

interface Shipment {
  id: string;
  shipment_name: string;
  product_type: string;
  destination_country: string;
  farmer_count: number;
  compliance_score: number | null;
  status: string;
}

interface ShipmentFarmer {
  id: string;
  farmer_name: string;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  village: string | null;
  district: string | null;
  state: string | null;
  satellite_status: string;
  deforestation_detected: boolean;
}

// ─── SVG icons (no lucide dependency) ────────────────────────────────────────
const IcoInfo   = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>;
const IcoCheck  = () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoWarn   = () => <svg width="15" height="15" fill="#d97706" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>;
const IcoErr    = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
const IcoShip   = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="1" y="3" width="15" height="13" rx="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;

// ─── EU buyer countries ───────────────────────────────────────────────────────
const EU_COUNTRIES = [
  'Austria','Belgium','Bulgaria','Croatia','Cyprus','Czech Republic','Denmark',
  'Estonia','Finland','France','Germany','Greece','Hungary','Ireland','Italy',
  'Latvia','Lithuania','Luxembourg','Malta','Netherlands','Poland','Portugal',
  'Romania','Slovakia','Slovenia','Spain','Sweden',
];

// ─── HS codes for EUDR commodities ───────────────────────────────────────────
const HS_CODES: { code: string; label: string }[] = [
  { code: '0901.11', label: '0901.11 — Coffee, not roasted, not decaffeinated' },
  { code: '0901.12', label: '0901.12 — Coffee, not roasted, decaffeinated' },
  { code: '0901.21', label: '0901.21 — Coffee, roasted, not decaffeinated' },
  { code: '1801.00', label: '1801.00 — Cocoa beans' },
  { code: '1511.10', label: '1511.10 — Palm oil (crude)' },
  { code: '4001.10', label: '4001.10 — Natural rubber latex' },
  { code: '1201.90', label: '1201.90 — Soya beans' },
];

function NewDDSInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useApp();

  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [farmers, setFarmers] = useState<ShipmentFarmer[]>([]);
  const [loadingShipments, setLoadingShipments] = useState(true);
  const [loadingFarmers, setLoadingFarmers] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Checklist state — user must confirm each item
  const [checks, setChecks] = useState({
    gpsVerified:       false,
    satelliteComplete: false,
    noDeforestation:   false,
    complianceScore:   false,
  });

  const allChecked = Object.values(checks).every(Boolean);

  const [form, setForm] = useState({
    referenceNumber: `DDS-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
    hsCode:          '0901.11',
    netMassKg:       '',
    invoiceNumber:   '',
    buyerName:       '',
    buyerAddress:    '',
    buyerCountry:    'Germany',
    shipmentId:      '',
  });

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  // Load shipments for selector
  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      const { data } = await supabase
        .from('shipments')
        .select('id,shipment_name,product_type,destination_country,farmer_count,compliance_score,status')
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      setShipments(data ?? []);
      setLoadingShipments(false);

      // Pre-select from query param
      const fromShipment = searchParams?.get('shipment_id');
      if (fromShipment && data) {
        const found = data.find(s => s.id === fromShipment);
        if (found) selectShipment(found, user.id);
      }
    })();
  }, [user?.id]);

  async function selectShipment(shipment: Shipment, userId: string) {
    setSelectedShipment(shipment);
    setForm(f => ({
      ...f,
      shipmentId:  shipment.id,
      buyerCountry: shipment.destination_country || 'Germany',
      // Auto-detect HS code from product type
      hsCode: shipment.product_type?.toLowerCase().includes('coffee') ? '0901.11'
            : shipment.product_type?.toLowerCase().includes('cocoa')  ? '1801.00'
            : shipment.product_type?.toLowerCase().includes('soy')    ? '1201.90'
            : f.hsCode,
    }));

    // Load farmers for this shipment
    setLoadingFarmers(true);
    const { data: farmerData } = await supabase
      .from('shipment_farmers')
      .select('id,farmer_name,gps_latitude,gps_longitude,land_area_hectares,village,district,state,satellite_status,deforestation_detected')
      .eq('shipment_id', shipment.id)
      .is('deleted_at', null);
    setFarmers(farmerData ?? []);
    setLoadingFarmers(false);

    // Auto-check if satellite checks pass
    if (farmerData) {
      const allCompliant = farmerData.every(f => f.satellite_status === 'compliant');
      const noneDeforested = farmerData.every(f => !f.deforestation_detected);
      setChecks(c => ({
        ...c,
        satelliteComplete: allCompliant,
        noDeforestation:   noneDeforested,
        gpsVerified:       farmerData.every(f => f.gps_latitude && f.gps_longitude),
        complianceScore:   allCompliant && noneDeforested,
      }));
    }
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm(p => ({ ...p, [k]: e.target.value }));
    setError(null);
  };

  // Generate proper EUDR-format XML with farmer GPS data
  function buildXML(): string {
    const now = new Date().toISOString();
    const compliantFarmers = farmers.filter(f => f.satellite_status === 'compliant' && !f.deforestation_detected);

    const geoDataLines = compliantFarmers.map(f => `
      <GeoLocation>
        <FarmerName>${escapeXml(f.farmer_name)}</FarmerName>
        <Latitude>${f.gps_latitude}</Latitude>
        <Longitude>${f.gps_longitude}</Longitude>
        <LandAreaHectares>${f.land_area_hectares}</LandAreaHectares>
        <Village>${escapeXml(f.village ?? '')}</Village>
        <District>${escapeXml(f.district ?? '')}</District>
        <State>${escapeXml(f.state ?? '')}</State>
        <CountryCode>IN</CountryCode>
        <SatelliteStatus>${f.satellite_status}</SatelliteStatus>
        <DeforestationDetected>false</DeforestationDetected>
      </GeoLocation>`).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<!--
  EUDR Due Diligence Statement
  Generated by NatureXpress EUDR Platform (eudr.naturexpress.in)
  EU Regulation 2023/1115 compliant format for TRACES NT submission
  Generated: ${now}
-->
<DueDiligenceStatement
  xmlns="urn:eudr:dds:v1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  version="1.0">

  <Header>
    <ReferenceNumber>${escapeXml(form.referenceNumber)}</ReferenceNumber>
    <SubmissionDate>${now}</SubmissionDate>
    <Platform>NatureXpress EUDR</Platform>
    <PlatformVersion>1.0</PlatformVersion>
  </Header>

  <Operator>
    <Country>IN</Country>
    <Type>Exporter</Type>
  </Operator>

  <Commodity>
    <HSCode>${escapeXml(form.hsCode)}</HSCode>
    <Description>${HS_CODES.find(h => h.code === form.hsCode)?.label.split(' — ')[1] ?? form.hsCode}</Description>
    <NetMassKg>${parseFloat(form.netMassKg) || 0}</NetMassKg>
    <InvoiceNumber>${escapeXml(form.invoiceNumber)}</InvoiceNumber>
    <OriginCountry>IN</OriginCountry>
    <ProductionCountry>IN</ProductionCountry>
  </Commodity>

  <Buyer>
    <Name>${escapeXml(form.buyerName)}</Name>
    <Address>${escapeXml(form.buyerAddress)}</Address>
    <Country>${escapeXml(form.buyerCountry)}</Country>
  </Buyer>

  <GeolocationData>
    <TotalFarmerCount>${compliantFarmers.length}</TotalFarmerCount>
    <VerificationCutoffDate>2020-12-31</VerificationCutoffDate>
    <SatelliteDataSource>Sentinel-2</SatelliteDataSource>${geoDataLines}
  </GeolocationData>

  <Compliance>
    <DeforestationFreeStatement>true</DeforestationFreeStatement>
    <VerificationMethod>Satellite imagery (Sentinel-2) + GPS polygon analysis</VerificationMethod>
    <AllFarmsVerified>${compliantFarmers.length === farmers.length ? 'true' : 'false'}</AllFarmsVerified>
    <ComplianceScore>${selectedShipment?.compliance_score ?? 100}</ComplianceScore>
    <EURegulation>2023/1115</EURegulation>
  </Compliance>

</DueDiligenceStatement>`;
  }

  function escapeXml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.buyerName.trim()) { setError('Buyer name is required'); return; }
    if (!form.referenceNumber.trim()) { setError('Reference number is required'); return; }
    if (!allChecked) { setError('Please confirm all compliance checklist items before creating the DDS'); return; }

    setSaving(true); setError(null);
    try {
      const xml = buildXML();

      const { data, error: insertErr } = await supabase
        .from('dds_submissions')
        .insert({
          user_id:          user!.id,
          shipment_id:      form.shipmentId || null,
          reference_number: form.referenceNumber.trim(),
          hs_code:          form.hsCode,
          net_mass_kg:      parseFloat(form.netMassKg) || 0,
          invoice_number:   form.invoiceNumber.trim(),
          buyer_name:       form.buyerName.trim(),
          buyer_address:    form.buyerAddress.trim(),
          buyer_country:    form.buyerCountry,
          xml_content:      xml,
          status:           'Draft',
          updated_at:       new Date().toISOString(),
        })
        .select('id')
        .single();

      if (insertErr) throw insertErr;

      // Log audit trail
      await supabase.from('audit_log').insert({
        user_id:    user!.id,
        action:     'DDS_CREATED',
        table_name: 'dds_submissions',
        record_id:  data.id,
        new_values: { reference_number: form.referenceNumber, buyer_name: form.buyerName, shipment_id: form.shipmentId },
      });

      router.push(`/dds/${data.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create DDS');
    } finally {
      setSaving(false);
    }
  }

  const inp: React.CSSProperties = {
    width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10,
    fontSize: 14, color: '#0f172a', background: '#f8fafc', outline: 'none',
    transition: 'all 0.15s', fontFamily: 'inherit', boxSizing: 'border-box',
  };
  const focusIn  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; e.target.style.boxShadow = 'none'; };

  const compliantCount  = farmers.filter(f => f.satellite_status === 'compliant').length;
  const deforestedCount = farmers.filter(f => f.deforestation_detected).length;

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8faff' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'spin .7s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  return (
    <div style={{ minHeight: '100vh', background: '#f8faff', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 32px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => router.push('/dds')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '6px 10px', borderRadius: 8, transition: 'all 0.15s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}>
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
            DDS
          </button>
          <svg width="5" height="5" viewBox="0 0 5 5" fill="#cbd5e1"><circle cx="2.5" cy="2.5" r="2.5"/></svg>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>New DDS Submission</h1>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '28px 32px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* ── Step 1: Link to Shipment ─────────────────────────────────────── */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: '#eff6ff', color: '#1a56db', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800 }}>1</div>
              <div>
                <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>Link to Shipment <span style={{ fontSize: 12, fontWeight: 500, color: '#94a3b8' }}>(recommended)</span></h2>
                <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0' }}>Connecting to a shipment auto-fills farmer GPS data into the DDS XML</p>
              </div>
            </div>
            <div style={{ padding: '20px 24px' }}>
              {loadingShipments ? (
                <div style={{ height: 44, background: '#f1f5f9', borderRadius: 10, animation: 'pulse 1.5s ease infinite' }} />
              ) : shipments.length === 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', background: '#fff7ed', border: '1px solid #fde68a', borderRadius: 10 }}>
                  <IcoWarn />
                  <span style={{ fontSize: 13, color: '#92400e' }}>No shipments found. <a href="/shipments/new" style={{ color: '#1a56db', fontWeight: 600 }}>Create a shipment first</a> to link farmer GPS data.</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ position: 'relative' }}>
                    <select
                      value={form.shipmentId}
                      onChange={e => {
                        const found = shipments.find(s => s.id === e.target.value);
                        if (found) selectShipment(found, user.id);
                        else { setSelectedShipment(null); setFarmers([]); setForm(f => ({ ...f, shipmentId: '' })); }
                      }}
                      style={{ ...inp, appearance: 'none', paddingRight: 40 }}
                      onFocus={focusIn} onBlur={focusOut}>
                      <option value="">— Select a shipment (optional) —</option>
                      {shipments.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.shipment_name} · {s.farmer_count} farmers · {s.destination_country} · Score: {s.compliance_score ?? 'N/A'}%
                        </option>
                      ))}
                    </select>
                    <div style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#94a3b8' }}><IcoShip /></div>
                  </div>

                  {/* Shipment preview card */}
                  {selectedShipment && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
                      {[
                        { label: 'Product', val: selectedShipment.product_type },
                        { label: 'Destination', val: selectedShipment.destination_country },
                        { label: 'Total Farmers', val: String(selectedShipment.farmer_count) },
                        { label: 'Compliance', val: `${selectedShipment.compliance_score ?? '—'}%`, ok: (selectedShipment.compliance_score ?? 0) >= 80 },
                      ].map(item => (
                        <div key={item.label} style={{ background: '#f8faff', borderRadius: 10, padding: '12px 14px', border: '1px solid #e8ecf4' }}>
                          <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 4px' }}>{item.label}</p>
                          <p style={{ fontSize: 15, fontWeight: 700, color: item.ok === false ? '#ef4444' : item.ok === true ? '#16a34a' : '#0f172a', margin: 0 }}>{item.val}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Farmer summary after loading */}
                  {loadingFarmers && (
                    <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 14, height: 14, border: '2px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'spin .7s linear infinite' }} />
                      Loading farmer data…
                    </div>
                  )}

                  {!loadingFarmers && farmers.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: deforestedCount > 0 ? '#fff7ed' : '#f0fdf4', border: `1px solid ${deforestedCount > 0 ? '#fde68a' : '#bbf7d0'}`, borderRadius: 10 }}>
                      {deforestedCount > 0 ? <IcoWarn /> : <div style={{ color: '#16a34a' }}><IcoCheck /></div>}
                      <span style={{ fontSize: 13, color: deforestedCount > 0 ? '#92400e' : '#15803d', fontWeight: 500 }}>
                        {compliantCount} of {farmers.length} farmers compliant
                        {deforestedCount > 0 && ` · ⚠ ${deforestedCount} farm(s) with deforestation detected`}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── Step 2: DDS Details ──────────────────────────────────────────── */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: '#eff6ff', color: '#1a56db', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800 }}>2</div>
              <div>
                <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>DDS Details</h2>
                <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0' }}>Commodity and reference information for the EU TRACES NT filing</p>
              </div>
            </div>

            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
              {error && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 14px' }}>
                  <IcoErr />
                  <span style={{ fontSize: 13, color: '#b91c1c' }}>{error}</span>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Reference Number <span style={{ color: '#ef4444' }}>*</span></label>
                  <input style={{ ...inp, fontFamily: 'monospace' }} value={form.referenceNumber} onChange={set('referenceNumber')} onFocus={focusIn} onBlur={focusOut} />
                  <p style={{ fontSize: 11, color: '#94a3b8', margin: '5px 0 0' }}>Auto-generated. You can edit this.</p>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Invoice Number</label>
                  <input style={inp} placeholder="INV-2026-001" value={form.invoiceNumber} onChange={set('invoiceNumber')} onFocus={focusIn} onBlur={focusOut} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>HS Code <span style={{ color: '#ef4444' }}>*</span></label>
                  <select style={{ ...inp, appearance: 'none' }} value={form.hsCode} onChange={set('hsCode')} onFocus={focusIn} onBlur={focusOut}>
                    {HS_CODES.map(h => <option key={h.code} value={h.code}>{h.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Net Mass (kg)</label>
                  <input style={inp} type="number" step="0.01" min="0" placeholder="e.g. 5000" value={form.netMassKg} onChange={set('netMassKg')} onFocus={focusIn} onBlur={focusOut} />
                </div>
              </div>

              {/* Separator */}
              <div style={{ height: 1, background: '#f1f5f9' }} />

              {/* Buyer info */}
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Buyer Name <span style={{ color: '#ef4444' }}>*</span></label>
                <input style={inp} placeholder="e.g. Rösterei München GmbH" value={form.buyerName} onChange={set('buyerName')} onFocus={focusIn} onBlur={focusOut} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Buyer Street Address</label>
                  <input style={inp} placeholder="Musterstraße 42, 80331 München" value={form.buyerAddress} onChange={set('buyerAddress')} onFocus={focusIn} onBlur={focusOut} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Buyer Country (EU) <span style={{ color: '#ef4444' }}>*</span></label>
                  <select style={{ ...inp, appearance: 'none' }} value={form.buyerCountry} onChange={set('buyerCountry')} onFocus={focusIn} onBlur={focusOut}>
                    {EU_COUNTRIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* ── Step 3: Compliance checklist ─────────────────────────────────── */}
          <div style={{ background: '#fff', border: `1.5px solid ${allChecked ? '#bbf7d0' : '#e2e8f0'}`, borderRadius: 16, overflow: 'hidden', transition: 'border-color 0.2s' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: allChecked ? '#f0fdf4' : '#eff6ff', color: allChecked ? '#16a34a' : '#1a56db', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800 }}>
                {allChecked ? <IcoCheck /> : '3'}
              </div>
              <div>
                <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>Pre-Submission Compliance Confirmation <span style={{ color: '#ef4444' }}>*</span></h2>
                <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0' }}>You must confirm all items before creating the DDS</p>
              </div>
            </div>

            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {([
                { key: 'gpsVerified',       label: 'All farm GPS coordinates have been verified and are accurate', desc: 'Every farmer in this shipment has confirmed GPS coordinates.' },
                { key: 'satelliteComplete',  label: 'Satellite deforestation checks are complete for all farms', desc: 'Sentinel-2 analysis has been run for every farm plot.' },
                { key: 'noDeforestation',    label: 'No deforestation detected after December 31, 2020', desc: 'No farm plots show forest cover loss after the EUDR legal cutoff date.' },
                { key: 'complianceScore',    label: 'Compliance score meets the 80% minimum threshold', desc: 'Overall shipment compliance score is 80% or above.' },
              ] as const).map(item => (
                <label key={item.key}
                  style={{ display: 'flex', alignItems: 'flex-start', gap: 14, cursor: 'pointer', padding: '12px 16px', borderRadius: 12, border: `1.5px solid ${checks[item.key] ? '#bbf7d0' : '#e2e8f0'}`, background: checks[item.key] ? '#f0fdf4' : '#fff', transition: 'all 0.15s' }}>
                  <div
                    onClick={() => setChecks(c => ({ ...c, [item.key]: !c[item.key] }))}
                    style={{ width: 20, height: 20, borderRadius: 6, border: `2px solid ${checks[item.key] ? '#16a34a' : '#d1d5db'}`, background: checks[item.key] ? '#16a34a' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1, cursor: 'pointer', transition: 'all 0.15s', color: '#fff' }}>
                    {checks[item.key] && <IcoCheck />}
                  </div>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', margin: '0 0 3px', lineHeight: 1.3 }}>{item.label}</p>
                    <p style={{ fontSize: 12, color: '#64748b', margin: 0, lineHeight: 1.5 }}>{item.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* ── XML preview ─────────────────────────────────────────────────── */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ padding: '14px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ color: '#64748b' }}><IcoInfo /></div>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: 0 }}>
                XML will be generated automatically when you submit
                {farmers.length > 0 && ` — will include ${compliantCount} verified farmer GPS location${compliantCount !== 1 ? 's' : ''}`}
              </p>
            </div>
            <div style={{ padding: '14px 24px', background: '#f8faff' }}>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0, lineHeight: 1.7 }}>
                The generated XML follows the EU EUDR TRACES NT format and includes:
                operator details (India), commodity HS code, net mass, buyer information,
                {farmers.length > 0 ? ` GPS coordinates for ${compliantCount} compliant farm plots,` : ''} satellite verification evidence, and compliance declarations.
              </p>
            </div>
          </div>

          {/* ── Action bar ──────────────────────────────────────────────────── */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14 }}>
            <button type="button" onClick={() => router.push('/dds')}
              style={{ padding: '10px 20px', background: 'none', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#64748b', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#94a3b8'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#e2e8f0'; }}>
              Cancel
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {!allChecked && (
                <p style={{ fontSize: 12, color: '#d97706', margin: 0, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <IcoWarn /> Confirm all 4 checklist items
                </p>
              )}
              <button type="submit" disabled={saving || !allChecked}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 28px', background: saving || !allChecked ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: saving || !allChecked ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: saving || !allChecked ? 'none' : '0 4px 16px rgba(26,86,219,0.4)', transition: 'all 0.15s' }}>
                {saving
                  ? <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin .7s linear infinite' }} /> Creating DDS…</>
                  : 'Create DDS & Generate XML →'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}`}</style>
    </div>
  );
}

// Next.js App Router requires useSearchParams() to be inside a Suspense boundary
export default function NewDDSPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8faff' }}>
        <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'spin .7s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    }>
      <NewDDSInner />
    </Suspense>
  );
}
