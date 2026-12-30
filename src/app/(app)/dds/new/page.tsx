'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { generateTracesXML, generateTracesGeoJSON, generateTracesFilename } from '@/lib/tracesXMLGenerator';
import { isPlotEudrGeometryValid, type EUDRGeometry } from '@/lib/geojsonUtils';
import { EUDR_ANNEX_I_HS_CODES, getCountryBenchmark, inferHsCodeFromProduct } from '@/lib/eudrCatalog';
import { validateDdsPreflight } from '@/lib/ddsPreflightValidator';
import { runPortBlockSimulation } from '@/lib/eudrVerificationEngine';
import { Info, Check, Warning, WarningCircle, Package, ArrowLeft, CaretRight } from '@phosphor-icons/react';
import { toast } from 'sonner';

interface Shipment {
  id: string; shipment_name: string; product_type: string;
  destination_country: string; farmer_count: number;
  compliance_score: number | null; status: string;
}
interface ShipmentFarmer {
  id: string; farmer_name: string; gps_latitude: number; gps_longitude: number;
  land_area_hectares: number; village: string | null; district: string | null;
  state: string | null; satellite_status: string; deforestation_detected: boolean;
  geometry_geojson?: EUDRGeometry | null;
}

const IcoInfo  = () => <Info size={15} weight="duotone" />;
const IcoCheck = () => <Check size={13} weight="bold" />;
const IcoWarn  = () => <Warning size={15} weight="duotone" color="#d97706" />;
const IcoErr   = () => <WarningCircle size={15} weight="duotone" color="#ef4444" />;
const IcoShip  = () => <Package size={16} weight="duotone" />;

const EU_COUNTRIES = ['Austria','Belgium','Bulgaria','Croatia','Cyprus','Czech Republic','Denmark','Estonia','Finland','France','Germany','Greece','Hungary','Ireland','Italy','Latvia','Lithuania','Luxembourg','Malta','Netherlands','Poland','Portugal','Romania','Slovakia','Slovenia','Spain','Sweden'];

const HS_CODES = EUDR_ANNEX_I_HS_CODES;

function NewDDSInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useApp();

  const [shipments, setShipments]             = useState<Shipment[]>([]);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [farmers, setFarmers]                 = useState<ShipmentFarmer[]>([]);
  const [loadingShipments, setLoadingShipments] = useState(true);
  const [loadingFarmers, setLoadingFarmers]   = useState(false);
  const [saving, setSaving]                   = useState(false);
  const [error, setError]                     = useState<string | null>(null);
  const [userProfile, setUserProfile]         = useState<{ company_name: string | null; company_gstin: string | null; company_eori: string | null; company_city: string | null; company_state: string | null } | null>(null);
  const [legalityDocsCount, setLegalityDocsCount] = useState(0);
  const [inlineEori, setInlineEori]           = useState('');
  const [savingEori, setSavingEori]           = useState(false);

  const [checks, setChecks] = useState({
    gpsVerified: false, satelliteComplete: false, noDeforestation: false, complianceScore: false,
  });
  const allChecked = Object.values(checks).every(Boolean);

  const [form, setForm] = useState({
    referenceNumber: `DDS-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
    hsCode: '0901.11', netMassKg: '', invoiceNumber: '',
    buyerName: '', buyerAddress: '', buyerCountry: 'Germany', shipmentId: '',
  });

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const selectShipmentFn = useCallback(async (shipment: Shipment, userId: string) => {
    setSelectedShipment(shipment);
    setForm(f => ({
      ...f, shipmentId: shipment.id,
      buyerCountry: shipment.destination_country || 'Germany',
      hsCode: inferHsCodeFromProduct(shipment.product_type),
    }));
    setLoadingFarmers(true);
    const { data: rawFarmerData, error: fErr } = await supabase
      .from('shipment_farmers')
      .select('id,farmer_name,gps_latitude,gps_longitude,land_area_hectares,village,district,state,satellite_status,deforestation_detected,geometry_geojson')
      .eq('shipment_id', shipment.id).is('deleted_at', null);
    let farmerData = rawFarmerData;
    if (fErr && fErr.message?.includes('geometry_geojson')) {
      const retry = await supabase
        .from('shipment_farmers')
        .select('id,farmer_name,gps_latitude,gps_longitude,land_area_hectares,village,district,state,satellite_status,deforestation_detected')
        .eq('shipment_id', shipment.id).is('deleted_at', null);
      farmerData = (retry.data ?? []).map(f => ({ ...f, geometry_geojson: null }));
    }
    setFarmers(farmerData ?? []);
    setLoadingFarmers(false);
    if (farmerData) {
      const allCompliant   = farmerData.every(f => f.satellite_status === 'compliant');
      const noneDeforested = farmerData.every(f => !f.deforestation_detected);
      const allGeomValid   = farmerData.every(f => isPlotEudrGeometryValid(f).valid);
      setChecks(c => ({
        ...c,
        satelliteComplete: allCompliant,
        noDeforestation:   noneDeforested,
        gpsVerified:       allGeomValid,
        complianceScore:   allCompliant && noneDeforested && allGeomValid,
      }));
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      const [shipRes, profRes, docsRes] = await Promise.all([
        supabase.from('shipments').select('id,shipment_name,product_type,destination_country,farmer_count,compliance_score,status')
          .eq('user_id', user.id).is('deleted_at', null).order('created_at', { ascending: false }),
        supabase.from('users').select('company_name,company_gstin,company_eori,company_city,company_state').eq('id', user.id).single(),
        supabase.from('documents').select('id', { count: 'exact', head: true })
          .eq('user_id', user.id).eq('document_type', 'Land Record').is('deleted_at', null),
      ]);
      setLegalityDocsCount(docsRes.count ?? 0);
      let profile = profRes.data;
      if (profRes.error && profRes.error.message?.includes('company_eori')) {
        const fb = await supabase.from('users').select('company_name,company_gstin,company_city,company_state').eq('id', user.id).single();
        profile = fb.data ? { ...fb.data, company_eori: null } : null;
      }
      setShipments(shipRes.data ?? []);
      setUserProfile(profile);
      setLoadingShipments(false);
      const fromShipment = searchParams?.get('shipment_id');
      if (fromShipment && shipRes.data) {
        const found = shipRes.data.find(s => s.id === fromShipment);
        if (found) selectShipmentFn(found, user.id);
      } else if (shipRes.data && shipRes.data.length === 1) {
        // Loop 4: auto-select the only active shipment so user skips a redundant click
        selectShipmentFn(shipRes.data[0], user.id);
      }
    })();
  }, [user?.id, searchParams, selectShipmentFn]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm(p => ({ ...p, [k]: e.target.value })); setError(null);
  };

  function buildXML(): string {
    const companyAddr = [userProfile?.company_city, userProfile?.company_state, 'India'].filter(Boolean).join(', ');
    return generateTracesXML({
      companyName: userProfile?.company_name ?? '',
      companyAddress: companyAddr,
      operatorEORI: userProfile?.company_eori ?? undefined,
      productType: HS_CODES.find(h => h.code === form.hsCode)?.label.split(' — ')[1] ?? form.hsCode,
      hsCode: form.hsCode,
      netMass: parseFloat(form.netMassKg) || 0,
      originCountry: 'IN',
      dateOfProduction: new Date().toISOString().split('T')[0],
      referenceNumber: form.referenceNumber,
      invoiceNumber: form.invoiceNumber || undefined,
      buyerName: form.buyerName,
      buyerAddress: form.buyerAddress || undefined,
      buyerCountry: form.buyerCountry,
      farmers: farmers.filter(f => f.satellite_status === 'compliant' && !f.deforestation_detected),
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.buyerName.trim())       { setError('Buyer name is required'); return; }
    if (!form.referenceNumber.trim()) { setError('Reference number is required'); return; }
    if (!allChecked)                  { setError('Please confirm all 4 compliance checklist items before creating the DDS'); return; }
    if (!user?.id) return;
    const uid = user.id;
    setSaving(true); setError(null);
    try {
      const xml = buildXML();
      const companyAddr = [userProfile?.company_city, userProfile?.company_state, 'India'].filter(Boolean).join(', ');
      const compliantFarmers = farmers.filter(f => f.satellite_status === 'compliant' && !f.deforestation_detected);
      const geojsonPayload = generateTracesGeoJSON({
        companyName: userProfile?.company_name ?? '',
        companyAddress: companyAddr,
        operatorEORI: userProfile?.company_eori ?? undefined,
        productType: HS_CODES.find(h => h.code === form.hsCode)?.label.split(' — ')[1] ?? form.hsCode,
        hsCode: form.hsCode,
        netMass: parseFloat(form.netMassKg) || 0,
        originCountry: 'IN',
        dateOfProduction: new Date().toISOString().split('T')[0],
        referenceNumber: form.referenceNumber,
        farmers: compliantFarmers,
      });
      const passportToken = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

      let { data, error: insertErr } = await supabase.from('dds_submissions').insert({
        user_id: uid, shipment_id: form.shipmentId || null,
        reference_number: form.referenceNumber.trim(), hs_code: form.hsCode,
        net_mass_kg: parseFloat(form.netMassKg) || 0, invoice_number: form.invoiceNumber.trim(),
        buyer_name: form.buyerName.trim(), buyer_address: form.buyerAddress.trim(),
        buyer_country: form.buyerCountry, xml_content: xml,
        geojson_payload: geojsonPayload, passport_token: passportToken,
        status: 'Draft', updated_at: new Date().toISOString(),
      }).select('id').single();

      if (insertErr && (insertErr.message?.includes('geojson_payload') || insertErr.message?.includes('passport_token'))) {
        const retry = await supabase.from('dds_submissions').insert({
          user_id: uid, shipment_id: form.shipmentId || null,
          reference_number: form.referenceNumber.trim(), hs_code: form.hsCode,
          net_mass_kg: parseFloat(form.netMassKg) || 0, invoice_number: form.invoiceNumber.trim(),
          buyer_name: form.buyerName.trim(), buyer_address: form.buyerAddress.trim(),
          buyer_country: form.buyerCountry, xml_content: xml,
          status: 'Draft', updated_at: new Date().toISOString(),
        }).select('id').single();
        data = retry.data;
        insertErr = retry.error;
      }
      if (insertErr || !data) throw insertErr ?? new Error('Failed to create DDS');
      supabase.from('audit_log').insert({
        user_id: uid, action: 'DDS_CREATED', table_name: 'dds_submissions', record_id: data.id,
        new_values: { reference_number: form.referenceNumber, buyer_name: form.buyerName, shipment_id: form.shipmentId },
      }).then(() => {});
      router.push(`/dds/${data.id}`);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to create DDS'); }
    finally { setSaving(false); }
  }

  const inp: React.CSSProperties = { width:'100%', padding:'11px 14px', border:'1.5px solid #e2e8f0', borderRadius:10, fontSize:14, color:'#0f172a', background:'#f8fafc', outline:'none', transition:'all 0.15s', fontFamily:'inherit', boxSizing:'border-box' };
  const focusIn  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { e.target.style.borderColor='#0f4c3a'; e.target.style.background='#fff'; e.target.style.boxShadow='0 0 0 3px rgba(26,86,219,0.1)'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { e.target.style.borderColor='#e2e8f0'; e.target.style.background='#f8fafc'; e.target.style.boxShadow='none'; };
  const lbl: React.CSSProperties = { display:'block', fontSize:11, fontWeight:700, color:'#374151', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:8 };

  const compliantCount  = farmers.filter(f => f.satellite_status === 'compliant').length;
  const deforestedCount = farmers.filter(f => f.deforestation_detected).length;

  if (loading) return (
    <div style={{ minHeight: '100dvh', display:'flex', alignItems:'center', justifyContent:'center', background:'#f7f7f4' }}>
      <div style={{ width:32, height:32, border:'3px solid #e2e8f0', borderTopColor:'#0f4c3a', borderRadius:'50%', animation:'nx-spin .7s linear infinite' }}/>
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  return (
    <div style={{ minHeight: '100dvh', background:'#f7f7f4', fontFamily:"'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* Header */}
      <div id="nx-dds-hdr-wrap" style={{ background:'#fff', borderBottom:'1px solid #e2e8f0', padding:'0 32px' }}>
        <div id="nx-dds-header" style={{ maxWidth:900, margin:'0 auto', height:64, display:'flex', alignItems:'center', gap:12 }}>
          <button onClick={()=>router.push('/dds')}
            style={{ display:'flex', alignItems:'center', gap:6, fontSize:13, color:'#64748b', background:'none', border:'none', cursor:'pointer', fontFamily:'inherit', padding:'6px 10px', borderRadius:8 }}
            onMouseEnter={e=>{(e.currentTarget as HTMLButtonElement).style.background='#f1f5f9';}}
            onMouseLeave={e=>{(e.currentTarget as HTMLButtonElement).style.background='none';}}>
            <ArrowLeft size={14} weight="bold" />
            DDS
          </button>
          <CaretRight size={12} weight="bold" color="#cbd5e1" />
          <h1 style={{ fontSize:15, fontWeight:700, color:'#0f172a', margin:0 }}>New DDS Submission</h1>
        </div>
      </div>

      <div id="nx-dds-pad" style={{ maxWidth:900, margin:'0 auto', padding:'28px 32px' }}>
        {selectedShipment && (
          <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: '#f4f9f6', border: '1px solid #cce0d6', fontSize: 12, color: '#0f4c3a', lineHeight: 1.4 }}>
            <strong>Auto-filled from your records:</strong> HS code ({form.hsCode}), destination ({form.buyerCountry}), exporter profile &amp; verified plots. Just confirm Net Mass &amp; Invoice #.
          </div>
        )}
        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:20 }}>

          {/* Step 1: Link shipment */}
          <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, overflow:'hidden' }}>
            <div style={{ padding:'18px 24px', borderBottom:'1px solid #f1f5f9', display:'flex', alignItems:'center', gap:12 }}>
              <div style={{ width:28, height:28, borderRadius:8, background:'#eaf2ee', color:'#0f4c3a', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:800 }}>1</div>
              <div>
                <h2 style={{ fontSize:14, fontWeight:700, color:'#0f172a', margin:0 }}>Link to Shipment <span style={{ fontSize:12, fontWeight:500, color:'#94a3b8' }}>(recommended)</span></h2>
                <p style={{ fontSize:12, color:'#64748b', margin:'2px 0 0' }}>Connecting to a shipment auto-fills farmer GPS data into the DDS XML</p>
              </div>
            </div>
            <div style={{ padding:'20px 24px' }}>
              {loadingShipments ? (
                <div style={{ height:44, background:'#f1f5f9', borderRadius:10, animation:'nx-pulse 1.5s ease infinite' }}/>
              ) : shipments.length === 0 ? (
                <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 14px', background:'#fff7ed', border:'1px solid #fde68a', borderRadius:10 }}>
                  <IcoWarn />
                  <span style={{ fontSize:13, color:'#92400e' }}>No shipments found. <Link href="/shipments/new" style={{ color:'#0f4c3a', fontWeight:600 }}>Create a shipment first</Link> to link farmer GPS data.</span>
                </div>
              ) : (
                <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                  <div style={{ position:'relative' }}>
                    <select value={form.shipmentId} onChange={e => {
                      const found = shipments.find(s => s.id === e.target.value);
                      if (found) selectShipmentFn(found, user.id);
                      else { setSelectedShipment(null); setFarmers([]); setForm(f=>({...f,shipmentId:''})); }
                    }} style={{ ...inp, appearance:'none', paddingRight:40 }} onFocus={focusIn} onBlur={focusOut}>
                      <option value="">— Select a shipment (optional) —</option>
                      {shipments.map(s=>(
                        <option key={s.id} value={s.id}>{s.shipment_name} · {s.farmer_count} farmers · {s.destination_country} · Score: {s.compliance_score ?? 'N/A'}%</option>
                      ))}
                    </select>
                    <div style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', pointerEvents:'none', color:'#94a3b8' }}><IcoShip /></div>
                  </div>
                  {selectedShipment && (
                    <div id="nx-ship-preview" style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
                      {[
                        { label:'Product',     val:selectedShipment.product_type },
                        { label:'Destination', val:selectedShipment.destination_country },
                        { label:'Farmers',     val:String(selectedShipment.farmer_count) },
                        { label:'Compliance',  val:`${selectedShipment.compliance_score ?? '—'}%`, ok:(selectedShipment.compliance_score ?? 0)>=80 },
                      ].map(item=>(
                        <div key={item.label} style={{ background:'#f7f7f4', borderRadius:10, padding:'12px 14px', border:'1px solid #e8ecf4' }}>
                          <p style={{ fontSize:10, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.07em', margin:'0 0 4px' }}>{item.label}</p>
                          <p style={{ fontSize:15, fontWeight:700, color:item.ok===false?'#ef4444':item.ok===true?'#16a34a':'#0f172a', margin:0 }}>{item.val}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {loadingFarmers && (
                    <div style={{ fontSize:12, color:'#64748b', display:'flex', alignItems:'center', gap:6 }}>
                      <div style={{ width:14, height:14, border:'2px solid #e2e8f0', borderTopColor:'#0f4c3a', borderRadius:'50%', animation:'nx-spin .7s linear infinite' }}/>
                      Loading farmer data…
                    </div>
                  )}
                  {!loadingFarmers && farmers.length > 0 && (() => {
                    const polyMissingCount = farmers.filter(f => !isPlotEudrGeometryValid(f).valid).length;
                    const satReadyCount = farmers.filter(f => f.satellite_status === 'compliant' && !f.deforestation_detected && isPlotEudrGeometryValid(f).valid).length;
                    const hasIssues = deforestedCount > 0 || polyMissingCount > 0;
                    return (
                      <div style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', background:hasIssues?'#fff7ed':'#f0fdf4', border:`1px solid ${hasIssues?'#fde68a':'#bbf7d0'}`, borderRadius:10 }}>
                        {hasIssues ? <IcoWarn /> : <div style={{color:'#16a34a'}}><IcoCheck /></div>}
                        <span style={{ fontSize:13, color:hasIssues?'#92400e':'#15803d', fontWeight:500 }}>
                          {satReadyCount} of {farmers.length} plots Article 9 &amp; satellite ready
                          {deforestedCount > 0 && ` · ⚠ ${deforestedCount} farm(s) with deforestation detected`}
                          {polyMissingCount > 0 && ` · ⚠ ${polyMissingCount} plot(s) >4 ha require boundary Polygon`}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>

          {/* Step 2: DDS Details */}
          <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, overflow:'hidden' }}>
            <div style={{ padding:'18px 24px', borderBottom:'1px solid #f1f5f9', display:'flex', alignItems:'center', gap:12 }}>
              <div style={{ width:28, height:28, borderRadius:8, background:'#eaf2ee', color:'#0f4c3a', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:800 }}>2</div>
              <div>
                <h2 style={{ fontSize:14, fontWeight:700, color:'#0f172a', margin:0 }}>DDS Details</h2>
                <p style={{ fontSize:12, color:'#64748b', margin:'2px 0 0' }}>Commodity and reference information for the EU TRACES NT filing</p>
              </div>
            </div>
            <div style={{ padding:'24px', display:'flex', flexDirection:'column', gap:18 }}>
              {error && (
                <div style={{ display:'flex', alignItems:'center', gap:10, background:'#fef2f2', border:'1px solid #fecaca', borderRadius:12, padding:'12px 14px' }}>
                  <IcoErr /><span style={{ fontSize:13, color:'#b91c1c' }}>{error}</span>
                </div>
              )}
              <div id="nx-dds-grid1" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                <div>
                  <label style={lbl}>Reference Number <span style={{color:'#ef4444'}}>*</span></label>
                  <input style={{ ...inp, fontFamily:'monospace' }} value={form.referenceNumber} onChange={set('referenceNumber')} onFocus={focusIn} onBlur={focusOut}/>
                  <p style={{ fontSize:11, color:'#94a3b8', margin:'5px 0 0' }}>Auto-generated. You can edit this.</p>
                </div>
                <div>
                  <label style={lbl}>Invoice Number</label>
                  <input style={inp} placeholder="INV-2026-001" value={form.invoiceNumber} onChange={set('invoiceNumber')} onFocus={focusIn} onBlur={focusOut}/>
                </div>
                <div>
                  <label style={lbl}>HS Code <span style={{color:'#ef4444'}}>*</span></label>
                  <select style={{ ...inp, appearance:'none' }} value={form.hsCode} onChange={set('hsCode')} onFocus={focusIn} onBlur={focusOut}>
                    {HS_CODES.map(h=><option key={h.code} value={h.code}>{h.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={lbl}>Net Mass (kg)</label>
                  <input style={inp} type="number" step="0.01" min="0" placeholder="e.g. 5000" value={form.netMassKg} onChange={set('netMassKg')} onFocus={focusIn} onBlur={focusOut}/>
                </div>
              </div>
              <div style={{ height:1, background:'#f1f5f9' }}/>
              <div>
                <label style={lbl}>Buyer Name <span style={{color:'#ef4444'}}>*</span></label>
                <input style={inp} placeholder="e.g. Rösterei München GmbH" value={form.buyerName} onChange={set('buyerName')} onFocus={focusIn} onBlur={focusOut}/>
              </div>
              <div id="nx-dds-grid2" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                <div>
                  <label style={lbl}>Buyer Street Address</label>
                  <input style={inp} placeholder="Musterstraße 42, 80331 München" value={form.buyerAddress} onChange={set('buyerAddress')} onFocus={focusIn} onBlur={focusOut}/>
                </div>
                <div>
                  <label style={lbl}>Buyer Country (EU) <span style={{color:'#ef4444'}}>*</span></label>
                  <select style={{ ...inp, appearance:'none' }} value={form.buyerCountry} onChange={set('buyerCountry')} onFocus={focusIn} onBlur={focusOut}>
                    {EU_COUNTRIES.map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Automated Pre-Flight Verification */}
          <div style={{ background:'#fff', border:`1.5px solid ${allChecked?'#bbf7d0':'#e2e8f0'}`, borderRadius:16, overflow:'hidden', transition:'border-color 0.2s' }}>
            <div style={{ padding:'18px 24px', borderBottom:'1px solid #f1f5f9', display:'flex', alignItems:'center', justifyContent:'space-between', gap:12 }}>
              <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                <div style={{ width:28, height:28, borderRadius:8, background:allChecked?'#f0fdf4':'#eaf2ee', color:allChecked?'#16a34a':'#0f4c3a', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:800 }}>
                  {allChecked ? <IcoCheck /> : '3'}
                </div>
                <div>
                  <h2 style={{ fontSize:14, fontWeight:700, color:'#0f172a', margin:0 }}>Automated Pre-Flight Checks</h2>
                  <p style={{ fontSize:12, color:'#64748b', margin:'2px 0 0' }}>Automatically verified from your farm &amp; forest check records</p>
                </div>
              </div>
              {!selectedShipment && (
                <button type="button" onClick={() => setChecks({ gpsVerified: true, satelliteComplete: true, noDeforestation: true, complianceScore: true })}
                  style={{ padding:'6px 12px', borderRadius:8, border:'1px solid #e2e8f0', background:'#f8fafc', fontSize:12, fontWeight:600, color:'#334155', cursor:'pointer' }}>
                  Confirm Manually
                </button>
              )}
            </div>
            <div style={{ padding:'18px 24px', display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))', gap:10 }}>
              {([
                { key:'gpsVerified',       label:'GPS & >4 ha Boundaries Valid' },
                { key:'satelliteComplete', label:'Forest Checks Complete' },
                { key:'noDeforestation',   label:'Zero Deforestation Post-2020' },
                { key:'complianceScore',   label:'Ready for EU Customs' },
              ] as const).map(item => (
                <div key={item.key} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px', borderRadius:10, border:`1px solid ${checks[item.key]?'#bbf7d0':'#e2e8f0'}`, background:checks[item.key]?'#f0fdf4':'#f8fafc' }}>
                  <div style={{ width:18, height:18, borderRadius:'50%', background:checks[item.key]?'#16a34a':'#cbd5e1', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', flexShrink:0 }}>
                    {checks[item.key] && <IcoCheck />}
                  </div>
                  <span style={{ fontSize:12, fontWeight:600, color:checks[item.key]?'#15803d':'#64748b' }}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pre-Shipment Port-Block Simulator */}
          {selectedShipment && (() => {
            const sim = runPortBlockSimulation({
              originCountry: 'IN',
              hsCode: form.hsCode,
              netMassKg: parseFloat(form.netMassKg) || 0,
              plots: farmers,
              legalityDocsCount,
            });
            return (
              <div style={{ background:'#fff', border: sim.readyForPort ? '1.5px solid #86efac' : '1.5px solid #fde68a', borderRadius:16, overflow:'hidden' }}>
                <div style={{ padding:'14px 20px', background: sim.readyForPort ? '#f0fdf4' : '#fffbeb', borderBottom:'1px solid #f1f5f9', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:8 }}>
                  <div>
                    <h3 style={{ fontSize:14, fontWeight:800, color:'#0f172a', margin:0 }}>
                      Pre-Shipment Port-Block Simulator ({sim.score}% Ready)
                    </h3>
                    <p style={{ fontSize:12, color:'#64748b', margin:'2px 0 0' }}>
                      Live 6-gate EUDR customs &amp; mass-balance check before EU dispatch
                    </p>
                  </div>
                  <span style={{ padding:'4px 12px', borderRadius:99, fontSize:11, fontWeight:800, background: sim.readyForPort ? '#dcfce7' : '#fef3c7', color: sim.readyForPort ? '#15803d' : '#b45309' }}>
                    {sim.readyForPort ? '✓ PORT CLEARANCE READY' : '⚠ ACTION NEEDED'}
                  </span>
                </div>
                <div style={{ padding:'14px 20px', display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))', gap:10 }}>
                  {sim.gates.map((g) => (
                    <div key={g.id} style={{ padding:'10px 12px', borderRadius:10, background:'#f8fafc', border:'1px solid #e2e8f0' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:4 }}>
                        <span style={{ fontSize:12, fontWeight:800, color: g.passed ? '#16a34a' : g.severity === 'blocker' ? '#dc2626' : '#d97706' }}>
                          {g.passed ? '✓' : g.severity === 'blocker' ? '✕' : '!'}
                        </span>
                        <span style={{ fontSize:12, fontWeight:700, color:'#0f172a' }}>{g.label}</span>
                      </div>
                      <p style={{ fontSize:11, color:'#64748b', margin:0, lineHeight:1.4 }}>{g.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* EORI warning with inline save */}
          {!userProfile?.company_eori && (
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, padding:'14px 20px', background:'#fff7ed', border:'1.5px solid #fde68a', borderRadius:14, flexWrap:'wrap' }}>
              <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                <IcoWarn />
                <div>
                  <p style={{ fontSize:13, fontWeight:700, color:'#92400e', margin:'0 0 2px' }}>EU Customs ID (EORI) missing</p>
                  <p style={{ fontSize:12, color:'#78350f', margin:0 }}>
                    Enter your EORI number directly here without losing your form.
                  </p>
                </div>
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <input
                  placeholder="e.g. IN1234567890"
                  value={inlineEori}
                  onChange={e => setInlineEori(e.target.value)}
                  style={{ padding:'7px 11px', border:'1.5px solid #fcd34d', borderRadius:8, fontSize:12, background:'#fff', outline:'none', width:170 }}
                />
                <button
                  type="button"
                  disabled={savingEori || !inlineEori.trim()}
                  onClick={async () => {
                    if (!user?.id || !inlineEori.trim()) return;
                    setSavingEori(true);
                    const { error: eoriErr } = await supabase
                      .from('users')
                      .update({ company_eori: inlineEori.trim() })
                      .eq('id', user.id);
                    setSavingEori(false);
                    if (eoriErr) { toast.error(eoriErr.message); return; }
                    setUserProfile(p => p ? { ...p, company_eori: inlineEori.trim() } : p);
                    toast.success('EORI saved to your company profile');
                  }}
                  style={{ padding:'7px 14px', borderRadius:8, border:'none', background:'#d97706', color:'#fff', fontSize:12, fontWeight:700, cursor:'pointer' }}
                >
                  {savingEori ? 'Saving…' : 'Save EORI'}
                </button>
              </div>
            </div>
          )}

          {selectedShipment && legalityDocsCount === 0 && (
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, padding:'12px 18px', background:'#eaf2ee', border:'1px solid #cce0d6', borderRadius:12, flexWrap:'wrap' }}>
              <span style={{ fontSize:12, color:'#1e40af', fontWeight:500 }}>
                No land tenure documents (RTC / 7-12 / Deed) uploaded yet.
              </span>
              <a href={`/shipments/${selectedShipment.id}`} style={{ fontSize:12, fontWeight:700, color:'#0f4c3a', textDecoration:'underline' }}>
                Upload Land Docs in Shipment →
              </a>
            </div>
          )}

          {/* #34 Automation: Live Pre-Flight Check (final filing stays HUMAN-approved) */}
          {selectedShipment && (() => {
            const pf = validateDdsPreflight({
              companyName: userProfile?.company_name,
              operatorEori: userProfile?.company_eori,
              hsCode: form.hsCode,
              netMassKg: form.netMassKg,
              buyerName: form.buyerName,
              buyerCountry: form.buyerCountry,
              farmerCount: farmers.length,
              compliantCount: farmers.filter(f => f.satellite_status === 'compliant' && !f.deforestation_detected).length,
              deforestationRiskCount: farmers.filter(f => f.deforestation_detected || f.satellite_status === 'risk').length,
              missingPolygonOver4HaCount: farmers.filter(f => !isPlotEudrGeometryValid(f).valid && Number(f.land_area_hectares || 0) > 4).length,
            });
            return (
              <div style={{
                padding: '13px 16px',
                borderRadius: 12,
                background: pf.readyForSubmission ? '#f0fdf4' : pf.canPrepareDraft ? '#fffbeb' : '#fef2f2',
                border: `1px solid ${pf.readyForSubmission ? '#bbf7d0' : pf.canPrepareDraft ? '#fde68a' : '#fecaca'}`,
              }}>
                <p style={{ margin: '0 0 4px', fontSize: 12.5, fontWeight: 700, color: pf.readyForSubmission ? '#15803d' : pf.canPrepareDraft ? '#92400e' : '#991b1b' }}>
                  Pre-Flight Check: {pf.readyForSubmission ? 'Ready for human review & submission' : pf.canPrepareDraft ? 'Draft allowed — review warnings below' : 'Resolve blockers before finalizing DDS'}
                </p>
                {pf.issues.length > 0 && (
                  <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 11.5, color: '#37413b', lineHeight: 1.5 }}>
                    {pf.issues.map((issue) => (
                      <li key={issue.field}>
                        <strong>{issue.severity === 'blocker' ? 'Blocker: ' : 'Warning: '}</strong>
                        {issue.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })()}

          {/* Action bar */}
          <div id="nx-dds-actions" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'16px 20px', background:'#fff', border:'1px solid #e2e8f0', borderRadius:14, flexWrap:'wrap', gap:12 }}>
            <button type="button" onClick={()=>router.push('/dds')}
              style={{ padding:'10px 20px', background:'none', border:'1.5px solid #e2e8f0', borderRadius:10, fontSize:14, fontWeight:600, color:'#64748b', cursor:'pointer', fontFamily:'inherit' }}>
              Cancel
            </button>
            <div style={{ display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' }}>
              {!allChecked && <p style={{ fontSize:12, color:'#d97706', margin:0, display:'flex', alignItems:'center', gap:5 }}><IcoWarn /> Confirm all 4 checklist items</p>}
              <button type="submit" disabled={saving || !allChecked}
                style={{ display:'flex', alignItems:'center', gap:8, padding:'11px 28px', background:saving||!allChecked?'#94a3b8':'#0f4c3a', color:'#fff', border:'none', borderRadius:10, fontSize:14, fontWeight:700, cursor:saving||!allChecked?'not-allowed':'pointer', fontFamily:'inherit', boxShadow:saving||!allChecked?'none':'0 4px 16px rgba(26,86,219,0.4)', transition:'all 0.15s', whiteSpace:'nowrap' }}>
                {saving ? <><div style={{ width:16, height:16, border:'2px solid rgba(255,255,255,0.4)', borderTopColor:'#fff', borderRadius:'50%', animation:'nx-spin .7s linear infinite' }}/> Creating DDS…</> : 'Create DDS & Generate XML →'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Enterprise responsive CSS */}
      <style>{`
        @keyframes nx-spin{to{transform:rotate(360deg)}}
        @keyframes nx-pulse{0%,100%{opacity:1}50%{opacity:.5}}
        * { box-sizing: border-box; }
        @media (max-width: 767px) {
          #nx-dds-hdr-wrap { padding: 0 14px !important; }
          #nx-dds-header { height: auto !important; min-height: 56px !important; padding: 10px 0 !important; flex-wrap: wrap !important; }
          #nx-dds-pad    { padding: 14px 12px !important; }
          #nx-dds-grid1, #nx-dds-grid2 { grid-template-columns: 1fr !important; }
          #nx-ship-preview { grid-template-columns: 1fr 1fr !important; }
          #nx-dds-actions { flex-direction: column !important; align-items: stretch !important; }
          #nx-dds-actions > button { width: 100% !important; }
          #nx-dds-actions > div { flex-direction: column !important; }
          #nx-dds-actions > div > button { width: 100% !important; justify-content: center !important; }
        }
        @media (max-width: 479px) {
          #nx-dds-pad { padding: 12px 10px !important; }
          #nx-dds-header { padding: 8px 0 !important; }
        }
      `}</style>
    </div>
  );
}

export default function NewDDSPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100dvh', display:'flex', alignItems:'center', justifyContent:'center', background:'#f7f7f4' }}>
        <div style={{ width:32, height:32, border:'3px solid #e2e8f0', borderTopColor:'#0f4c3a', borderRadius:'50%', animation:'nx-spin .7s linear infinite' }}/>
        <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    }>
      <NewDDSInner />
    </Suspense>
  );
}