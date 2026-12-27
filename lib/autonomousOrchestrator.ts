// lib/autonomousOrchestrator.ts — Zero-Touch End-to-End EUDR Compliance Orchestrator

import type { SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';
import { autoHealGeometry, type EUDRGeometry } from './geojsonUtils';
import { verifyFarmersBatch } from './satelliteVerifyCore';
import { analyzeAndScoreShipment } from './shipmentScorer';
import { runPortBlockSimulation, type PortSimulationReport } from './eudrVerificationEngine';
import { inferHsCodeFromProduct } from './eudrCatalog';
import { generateTracesGeoJSON, generateTracesXML } from './tracesXMLGenerator';
import { sealAuditBundleInDb } from './auditLocker';
import { injectWSSecurityIntoSoapEnvelope, parseTracesSoapResponse } from './tracesSoapClient';

export interface OrchestratorStageResult {
  stage: string;
  status: 'completed' | 'skipped' | 'action_required';
  detail: string;
}

export interface ZeroTouchResult {
  shipmentId: string;
  outcome: 'auto_sealed' | 'auto_submitted_traces' | 'remediation_required';
  healedPlotsCount: number;
  reverifiedPlotsCount: number;
  complianceScore: number;
  portReport: PortSimulationReport;
  ddsId?: string;
  referenceNumber?: string;
  passportUrl?: string;
  auditSealHash?: string;
  tracesReferenceNumber?: string | null;
  remediationTasks: Array<{ farmerId: string; farmerName: string; action: string }>;
  stages: OrchestratorStageResult[];
}

export async function runZeroTouchPipeline(
  supabase: SupabaseClient,
  params: {
    shipmentId: string;
    userId: string;
    autoSubmitTraces?: boolean;
    targetNetMassKg?: number;
  }
): Promise<ZeroTouchResult> {
  const { shipmentId, userId, autoSubmitTraces = false, targetNetMassKg } = params;
  const stages: OrchestratorStageResult[] = [];
  const remediationTasks: Array<{ farmerId: string; farmerName: string; action: string }> = [];

  const [{ data: shipment, error: shipErr }, { data: profile }] = await Promise.all([
    supabase.from('shipments').select('*').eq('id', shipmentId).eq('user_id', userId).single(),
    supabase.from('users').select('company_name, company_eori, company_city, company_state').eq('id', userId).single(),
  ]);

  if (shipErr || !shipment) {
    throw new Error('Shipment not found or access denied');
  }

  const { data: farmersRaw } = await supabase
    .from('shipment_farmers')
    .select('*')
    .eq('shipment_id', shipmentId)
    .is('deleted_at', null);

  const farmers = farmersRaw ?? [];

  // Stage 1: Autonomous Geometry Auto-Healing
  let healedPlotsCount = 0;
  for (const f of farmers) {
    if (f.geometry_geojson) {
      const healed = autoHealGeometry(f.geometry_geojson as EUDRGeometry);
      if (healed.fixesApplied.length > 0) {
        healedPlotsCount++;
        await supabase
          .from('shipment_farmers')
          .update({
            geometry_geojson: healed.geometry,
            geometry_type: healed.geometry.type,
            gps_latitude: healed.centroid.lat,
            gps_longitude: healed.centroid.lng,
            land_area_hectares: healed.areaHa || f.land_area_hectares,
          })
          .eq('id', f.id);
        f.geometry_geojson = healed.geometry;
        f.gps_latitude = healed.centroid.lat;
        f.gps_longitude = healed.centroid.lng;
      }
    }
  }
  stages.push({
    stage: 'Geometry Auto-Healer',
    status: 'completed',
    detail: healedPlotsCount > 0 ? `Repaired ${healedPlotsCount} plot(s) to RFC 7946` : 'All geometries valid',
  });

  // Stage 2: Stale or Pending Multi-Sensor Satellite Re-Verification (>30 days)
  const thirtyDaysAgo = Date.now() - 30 * 86400000;
  const staleIds = farmers
    .filter((f) => {
      if (f.satellite_status === 'pending' || f.satellite_status === 'failed') return true;
      if (!f.satellite_checked_at) return true;
      return new Date(f.satellite_checked_at).getTime() < thirtyDaysAgo;
    })
    .map((f) => String(f.id));

  let reverifiedPlotsCount = 0;
  if (staleIds.length > 0) {
    const satRes = await verifyFarmersBatch(supabase, userId, staleIds);
    reverifiedPlotsCount = satRes.processed;
  }
  stages.push({
    stage: 'Multi-Sensor Satellite',
    status: 'completed',
    detail: reverifiedPlotsCount > 0 ? `Verified ${reverifiedPlotsCount} plot(s) via Sentinel-2 + SAR` : 'All plots fresh (<30d)',
  });

  // Reload updated farmers & score shipment
  const { data: freshFarmersRaw } = await supabase
    .from('shipment_farmers')
    .select('*')
    .eq('shipment_id', shipmentId)
    .is('deleted_at', null);
  const freshFarmers = freshFarmersRaw ?? farmers;

  const scoreRes = await analyzeAndScoreShipment(shipmentId, userId);
  const hsCode = inferHsCodeFromProduct(shipment.product_type || 'Coffee');
  const netMassKg = Number(targetNetMassKg ?? shipment.net_mass_kg ?? shipment.net_weight_kg ?? shipment.total_weight_kg ?? 0);

  const portReport = runPortBlockSimulation({
    originCountry: 'IN',
    hsCode,
    netMassKg,
    plots: freshFarmers,
    legalityDocsCount: freshFarmers.filter((f) => f.legality_status === 'verified').length,
  });

  for (const f of freshFarmers) {
    if (f.satellite_status === 'risk' || f.deforestation_detected) {
      remediationTasks.push({
        farmerId: String(f.id),
        farmerName: String(f.farmer_name || 'Plot'),
        action: 'Deforestation/WDPA alert: quarantine plot or swap lot allocation',
      });
    } else if (Number(f.land_area_hectares || 0) > 4 && f.geometry_geojson?.type !== 'Polygon') {
      remediationTasks.push({
        farmerId: String(f.id),
        farmerName: String(f.farmer_name || 'Plot'),
        action: 'Plot >4 ha requires closed GeoJSON polygon boundary',
      });
    }
  }

  stages.push({
    stage: 'Port-Gate & Mass Balance',
    status: portReport.readyForPort ? 'completed' : 'action_required',
    detail: `Score ${portReport.score}% (${portReport.countryTier} Risk)`,
  });

  if (!portReport.readyForPort || remediationTasks.length > 0) {
    return {
      shipmentId,
      outcome: 'remediation_required',
      healedPlotsCount,
      reverifiedPlotsCount,
      complianceScore: scoreRes.compliance_score,
      portReport,
      remediationTasks,
      stages,
    };
  }

  // Stage 3: Auto-Draft DDS + 5-Year Cryptographic Audit Seal
  const referenceNumber = `DDS-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
  const passportToken = randomUUID();
  const tracesInput = {
    companyName: profile?.company_name || 'Exporter',
    companyAddress: [profile?.company_city, profile?.company_state, 'India'].filter(Boolean).join(', '),
    operatorEORI: profile?.company_eori || undefined,
    productType: shipment.product_type || 'Coffee',
    hsCode,
    netMass: netMassKg,
    originCountry: 'IN',
    dateOfProduction: new Date().toISOString().split('T')[0],
    referenceNumber,
    buyerCountry: shipment.destination_country || 'DE',
    countryRiskTier: portReport.countryTier,
    farmers: freshFarmers,
  };

  const xmlContent = generateTracesXML(tracesInput);
  const geojson = generateTracesGeoJSON(tracesInput);
  const sealed = await sealAuditBundleInDb(supabase, {
    shipmentId,
    userId,
    referenceNumber,
    geojson,
    farmersEvidence: freshFarmers.map((f) => ({
      id: f.id,
      satellite_status: f.satellite_status,
      satellite_evidence: f.satellite_evidence ?? null,
    })),
    massBalanceSummary: portReport.massBalance,
  });

  const { data: insertedDds } = await supabase
    .from('dds_submissions')
    .insert({
      user_id: userId,
      shipment_id: shipmentId,
      reference_number: referenceNumber,
      hs_code: hsCode,
      net_mass_kg: netMassKg,
      buyer_country: shipment.destination_country || 'DE',
      status: 'Ready',
      xml_content: xmlContent,
      geojson_payload: geojson,
      passport_token: passportToken,
      audit_bundle_hash: sealed.sha256Hash,
    })
    .select('id')
    .single();

  stages.push({
    stage: 'Audit Locker & Passport',
    status: 'completed',
    detail: `Sealed SHA-256 ${sealed.sha256Hash.slice(0, 12)}...`,
  });

  // Stage 4: Optional Auto-Submit to TRACES NT
  let tracesReferenceNumber: string | null = null;
  let outcome: ZeroTouchResult['outcome'] = 'auto_sealed';

  const tracesUser = process.env.TRACES_USERNAME;
  const tracesKey = process.env.TRACES_WEB_SERVICE_KEY;
  if (autoSubmitTraces && tracesUser && tracesKey && insertedDds?.id) {
    try {
      const endpoint = process.env.TRACES_ACCEPTANCE_URL || 'https://acceptance.eudr.webcloud.ec.europa.eu/tracesnt/ws/EUDRDueDiligenceStatementServiceV4';
      const signedSoap = injectWSSecurityIntoSoapEnvelope(xmlContent, tracesUser, tracesKey);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          SOAPAction: '"http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4/submitDds"',
        },
        body: signedSoap,
        signal: AbortSignal.timeout(25_000),
      });
      const txt = await res.text();
      const parsed = parseTracesSoapResponse(txt);
      if (res.ok && parsed.success) {
        tracesReferenceNumber = parsed.tracesReferenceNumber || parsed.ddsIdentifier || null;
        outcome = 'auto_submitted_traces';
        await supabase
          .from('dds_submissions')
          .update({
            status: 'Submitted',
            traces_reference_number: tracesReferenceNumber,
            traces_submitted_at: new Date().toISOString(),
          })
          .eq('id', insertedDds.id);
        stages.push({ stage: 'TRACES NT Filing', status: 'completed', detail: `Filed Ref ${tracesReferenceNumber || referenceNumber}` });
      } else {
        stages.push({ stage: 'TRACES NT Filing', status: 'action_required', detail: parsed.faultString || 'TRACES rejected' });
      }
    } catch {
      stages.push({ stage: 'TRACES NT Filing', status: 'action_required', detail: 'TRACES endpoint timeout' });
    }
  }

  return {
    shipmentId,
    outcome,
    healedPlotsCount,
    reverifiedPlotsCount,
    complianceScore: scoreRes.compliance_score,
    portReport,
    ddsId: insertedDds?.id,
    referenceNumber,
    passportUrl: `/passport/${passportToken}`,
    auditSealHash: sealed.sha256Hash,
    tracesReferenceNumber,
    remediationTasks,
    stages,
  };
}
