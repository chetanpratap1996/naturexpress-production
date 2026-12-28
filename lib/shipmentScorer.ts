import { createClient } from '@supabase/supabase-js';
import { calculateComplianceScore } from './scoringEngine';
import { isPlotEudrGeometryValid, requiresPolygon } from './geojsonUtils';
import { ExporterFormData, TraceabilityLevel, SupplierType, PlotSize } from '@/types';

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
  const riskTier = typeof shipment.country_risk_tier === 'string'
    ? shipment.country_risk_tier.toLowerCase()
    : 'low';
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
  const allHaveGPS = hasFarmers && farmerList.every((f: Record<string, unknown>) => f.gps_latitude && f.gps_longitude);
  const allSatelliteCompliant = hasFarmers && farmerList.every((f: Record<string, unknown>) => f.satellite_status === 'compliant');
  const anyDeforestation = hasFarmers && farmerList.some((f: Record<string, unknown>) => f.deforestation_detected || f.satellite_status === 'risk');
  const missingPolygons = farmerList.filter((f: Record<string, unknown>) =>
    requiresPolygon(Number(f.land_area_hectares)) && !isPlotEudrGeometryValid(f as Parameters<typeof isPlotEudrGeometryValid>[0]).valid
  );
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

  // 4. Calculate Score & enforce EUDR polygon penalty
  const complianceResult = calculateComplianceScore(formData);
  const finalScore = missingPolygons.length > 0 ? Math.min(complianceResult.score, 65) : complianceResult.score;

  // 5. Update Shipment
  const { error: updateErr } = await supabase
    .from('shipments')
    .update({
      compliance_score: finalScore,
      risk_level: complianceResult.riskLevel,
    })
    .eq('id', shipmentId);

  if (updateErr) {
    console.error('Failed to update shipment score:', updateErr);
  }

  const blockingIssues = complianceResult.gaps.filter(g => g.severity === 'Critical').map(g => g.description);
  if (missingPolygons.length > 0) {
    blockingIssues.unshift(`${missingPolygons.length} farm plot(s) exceed 4 ha and require a GeoJSON Polygon boundary under EUDR Article 9.`);
  }
  if (!profile?.company_eori) {
    blockingIssues.push('Exporter EORI number is missing in Settings (required for EU TRACES NT).');
  }

  return {
    headline: finalScore >= 80 ? 'Ready for EU Filing' : finalScore >= 50 ? 'Action Required' : 'Critical Non-Compliance',
    compliance_score: finalScore,
    risk_level: complianceResult.riskLevel,
    summary: `Shipment compliance score is ${finalScore}%. ${
      anyDeforestation ? 'Deforestation risks were detected.' : allSatelliteCompliant ? 'All plots verified deforestation-free.' : 'Some plots are pending or failed satellite verification.'
    } ${missingPolygons.length > 0 ? `${missingPolygons.length} plot(s) >4 ha need polygon boundaries.` : ''}`,
    action_items: complianceResult.recommendations.map(rec => ({
      priority: rec.priority,
      title: rec.title,
      detail: rec.description,
      deadline: complianceResult.estimatedTime,
    })),
    ready_to_file_dds: finalScore >= 80 && missingPolygons.length === 0 && allSatelliteCompliant && !anyDeforestation,
    blocking_issues: blockingIssues,
    positive_signals: complianceResult.strengths,
  };
}
