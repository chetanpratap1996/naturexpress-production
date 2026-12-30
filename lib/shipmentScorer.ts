import { createClient } from '@supabase/supabase-js';
import { calculateComplianceScore } from './scoringEngine';
import { isPlotEudrGeometryValid, requiresPolygon } from './geojsonUtils';
import { evaluateYieldPlausibility } from './yieldPlausibility';
import { ExporterFormData, RiskLevel, TraceabilityLevel, SupplierType, PlotSize } from '@/types';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Supabase admin credentials not set');
  }
  return createClient(url, key);
}

export function deriveScoringOriginAndSupplier(shipment: Record<string, unknown>): {
  exportCountry: string;
  supplierType: SupplierType;
  supplyChainType: 'Direct' | 'Indirect';
} {
  // Derive origin country risk dynamically from explicit column or country_risk_tier
  const explicitOrigin = typeof shipment.export_country === 'string' && shipment.export_country.trim()
    ? shipment.export_country.trim()
    : null;
  // Fail closed: missing country_risk_tier MUST NOT silently default to Low-Risk India
  const riskTier = typeof shipment.country_risk_tier === 'string' && shipment.country_risk_tier.trim()
    ? shipment.country_risk_tier.trim().toLowerCase()
    : 'standard';
  const exportCountry = explicitOrigin
    ?? (riskTier === 'high' ? 'Other' : riskTier === 'standard' || riskTier === 'medium' ? 'Vietnam' : 'India');

  // Derive supplierType from filing_role (aggregator/middleman/trader -> indirect Trader risk)
  const filingRole = typeof shipment.filing_role === 'string'
    ? shipment.filing_role.toLowerCase()
    : 'operator';
  const isIndirect =
    filingRole.includes('trader') ||
    filingRole.includes('aggregator') ||
    filingRole.includes('middleman') ||
    filingRole.includes('broker');

  return {
    exportCountry,
    supplierType: isIndirect ? SupplierType.Trader : SupplierType.DirectFarmer,
    supplyChainType: isIndirect ? 'Indirect' : 'Direct',
  };
}

export async function analyzeAndScoreShipment(shipmentId: string, userId: string) {
  const supabase = getSupabaseAdmin();

  // 1. Fetch Shipment & Exporter Profile
  const [{ data: shipment, error: shipErr }, { data: profile }] = await Promise.all([
    supabase.from('shipments').select('*').eq('id', shipmentId).eq('user_id', userId).single(),
    supabase.from('users').select('company_name, company_eori').eq('id', userId).single(),
  ]);

  if (shipErr || !shipment) {
    throw new Error('Shipment not found or access denied');
  }

  // 2. Fetch Farmers
  const { data: farmers, error: farmErr } = await supabase
    .from('shipment_farmers')
    .select('*')
    .eq('shipment_id', shipmentId)
    .is('deleted_at', null);

  if (farmErr) {
    throw new Error('Failed to fetch farmers');
  }

  const farmerList = farmers || [];
  const hasFarmers = farmerList.length > 0;
  const isValidCoord = (lat: unknown, lng: unknown) => {
    if (lat === null || lat === undefined || lng === null || lng === undefined) return false;
    const nLat = Number(lat);
    const nLng = Number(lng);
    return Number.isFinite(nLat) && Number.isFinite(nLng) && nLat >= -90 && nLat <= 90 && nLng >= -180 && nLng <= 180;
  };
  const allHaveGPS = hasFarmers && farmerList.every((f: Record<string, unknown>) => isValidCoord(f.gps_latitude, f.gps_longitude));
  const allSatelliteCompliant = hasFarmers && farmerList.every((f: Record<string, unknown>) => f.satellite_status === 'compliant' && !f.deforestation_detected);
  const anyDeforestation = hasFarmers && farmerList.some((f: Record<string, unknown>) => f.deforestation_detected || f.satellite_status === 'risk');
  const invalidGeometries = farmerList.filter((f: Record<string, unknown>) =>
    !isPlotEudrGeometryValid(f as Parameters<typeof isPlotEudrGeometryValid>[0]).valid
  );
  const missingPolygons = farmerList.filter((f: Record<string, unknown>) =>
    requiresPolygon(Number(f.land_area_hectares)) && !isPlotEudrGeometryValid(f as Parameters<typeof isPlotEudrGeometryValid>[0]).valid
  );
  const totalPlotAreaHa = farmerList.reduce((sum: number, f: Record<string, unknown>) => sum + (Number(f.land_area_hectares) || 0), 0);
  const claimedWeightKg = Number(
    (shipment as Record<string, unknown>).net_weight_kg ??
    (shipment as Record<string, unknown>).quantity_kg ??
    (Number((shipment as Record<string, unknown>).quantity_mt || 0) * 1000)
  );
  const yieldCheck = evaluateYieldPlausibility({
    productType: shipment.product_type,
    hsCode: (shipment as Record<string, unknown>).hs_code as string | undefined,
    claimedNetWeightKg: claimedWeightKg > 0 ? claimedWeightKg : null,
    totalPlotAreaHa: totalPlotAreaHa > 0 ? totalPlotAreaHa : null,
  });
  const hasPolygons = hasFarmers && missingPolygons.length === 0;
  const hasLandRecords = hasFarmers && farmerList.every((f: Record<string, unknown>) =>
    Boolean(f.legality_status === 'verified' || f.survey_number || f.plot_number)
  );

  const hasAnyLargePlot = hasFarmers && farmerList.some((f: Record<string, unknown>) =>
    requiresPolygon(Number(f.land_area_hectares))
  );

  const plotSize = hasAnyLargePlot ? PlotSize.Large : PlotSize.Small;

  // 3. Map real data to ExporterFormData
  const { exportCountry, supplierType, supplyChainType } = deriveScoringOriginAndSupplier(shipment as Record<string, unknown>);
  const formData: ExporterFormData = {
    companyName: profile?.company_name || 'Exporter',
    productType: shipment.product_type || 'Coffee',
    exportCountry,
    supplierType,
    supplyChainType,
    supplierCount: farmerList.length,

    hasGPS: allHaveGPS,
    hasPolygons,
    isGpsAvailable: allHaveGPS,
    hasGPSData: allHaveGPS,
    geolocationData: allHaveGPS ? 'Available for all farmers' : 'Missing or incomplete',
    plotSize,

    deforestationRiskRegion: anyDeforestation,
    isHighDeforestationRisk: anyDeforestation,

    traceabilitySystem: hasFarmers,
    traceabilityLevel: hasPolygons ? TraceabilityLevel.Advanced : TraceabilityLevel.Basic,

    hasLandRecords,
    hasThirdPartyCert: farmerList.some((f: Record<string, unknown>) => Boolean(f.certification)),
    riskAssessmentConducted: allSatelliteCompliant,
    deforestationFreeCert: allSatelliteCompliant && !anyDeforestation,
    isFarmKnown: hasFarmers,
    hasSupplierList: hasFarmers,
  };

  // 4. Calculate Score & enforce strict EUDR fail-closed caps
  const complianceResult = calculateComplianceScore(formData);
  let finalScore = complianceResult.score;
  if (invalidGeometries.length > 0 || missingPolygons.length > 0) {
    finalScore = Math.min(finalScore, 65);
  }
  if (yieldCheck.status === 'implausible') {
    finalScore = Math.min(finalScore, 55);
  }
  if (anyDeforestation) {
    finalScore = Math.min(finalScore, 45);
  }
  const finalRiskLevel: RiskLevel =
    anyDeforestation || finalScore < 50
      ? RiskLevel.High
      : finalScore < 80
        ? RiskLevel.Medium
        : RiskLevel.Low;

  // 5. Update Shipment
  const { error: updateErr } = await supabase
    .from('shipments')
    .update({
      compliance_score: finalScore,
      risk_level: finalRiskLevel,
    })
    .eq('id', shipmentId);

  if (updateErr) {
    console.error('Failed to update shipment score:', updateErr);
  }

  const blockingIssues = complianceResult.gaps.filter(g => g.severity === 'Critical').map(g => g.description);
  if (missingPolygons.length > 0) {
    blockingIssues.unshift(`${missingPolygons.length} farm plot(s) exceed 4 ha and require a GeoJSON Polygon boundary under EUDR Article 9.`);
  } else if (invalidGeometries.length > 0) {
    blockingIssues.unshift(`${invalidGeometries.length} farm plot(s) have invalid geolocation geometry.`);
  }
  if (yieldCheck.status === 'implausible') {
    blockingIssues.unshift(yieldCheck.message);
  }
  const hasEori = Boolean(profile?.company_eori && String(profile.company_eori).trim());
  if (!hasEori) {
    blockingIssues.push('Exporter EORI number is missing in Settings (required for EU TRACES NT).');
  }

  const readyToFileDds =
    finalScore >= 80 &&
    invalidGeometries.length === 0 &&
    missingPolygons.length === 0 &&
    allSatelliteCompliant &&
    !anyDeforestation &&
    yieldCheck.status !== 'implausible' &&
    hasEori;

  return {
    headline: readyToFileDds ? 'Ready for DDS Preparation' : finalScore >= 50 ? 'Action Required' : 'Critical Non-Compliance',
    compliance_score: finalScore,
    risk_level: finalRiskLevel,
    yield_plausibility: yieldCheck,
    summary: `Shipment compliance score is ${finalScore}%. ${
      anyDeforestation ? 'Deforestation risks were detected.' : allSatelliteCompliant ? 'All plots verified deforestation-free.' : 'Some plots are pending or failed satellite verification.'
    } ${missingPolygons.length > 0 ? `${missingPolygons.length} plot(s) >4 ha need polygon boundaries.` : ''}`,
    action_items: complianceResult.recommendations.map(rec => ({
      priority: rec.priority,
      title: rec.title,
      detail: rec.description,
      deadline: complianceResult.estimatedTime,
    })),
    ready_to_file_dds: readyToFileDds,
    blocking_issues: blockingIssues,
    positive_signals: complianceResult.strengths,
  };
}
