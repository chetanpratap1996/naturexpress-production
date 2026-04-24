import { createClient } from '@supabase/supabase-js';
import { calculateComplianceScore } from './scoringEngine';
import { ExporterFormData, TraceabilityLevel, SupplierType, PlotSize } from '@/types';

// Supabase admin client to bypass RLS when updating from the server
function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Supabase admin credentials not set');
  }
  return createClient(url, key);
}

export async function analyzeAndScoreShipment(shipmentId: string, userId: string) {
  const supabase = getSupabaseAdmin();

  // 1. Fetch Shipment
  const { data: shipment, error: shipErr } = await supabase
    .from('shipments')
    .select('*')
    .eq('id', shipmentId)
    .eq('user_id', userId)
    .single();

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
  
  // Aggregate data for the scoring engine
  const hasFarmers = farmerList.length > 0;
  const allHaveGPS = hasFarmers && farmerList.every((f: any) => f.gps_latitude && f.gps_longitude);
  const anyDeforestation = hasFarmers && farmerList.some((f: any) => f.deforestation_detected || f.satellite_status === 'risk');
  const avgLandArea = hasFarmers 
    ? farmerList.reduce((acc: number, f: any) => acc + (Number(f.land_area_hectares) || 0), 0) / farmerList.length
    : 0;
  
  const plotSize = avgLandArea >= 4 ? PlotSize.Large : PlotSize.Small;

  // 3. Map to ExporterFormData
  const formData: ExporterFormData = {
    companyName: 'NatureXpress Exporter', // Default fallback
    productType: shipment.product_type || 'Other',
    exportCountry: shipment.destination_country || 'Other', // In absence of origin, use destination for risk approximation or assume it's from India
    supplierType: SupplierType.DirectFarmer,
    supplyChainType: 'Direct',
    supplierCount: farmerList.length,
    
    // GPS & Polygon info
    hasGPS: allHaveGPS,
    hasPolygons: false, // Simplifying for now
    isGpsAvailable: allHaveGPS,
    hasGPSData: allHaveGPS,
    geolocationData: allHaveGPS ? 'Available for all farmers' : 'Missing or incomplete',
    plotSize,

    // Deforestation Risk
    deforestationRiskRegion: anyDeforestation,
    isHighDeforestationRisk: anyDeforestation,

    // Traceability
    traceabilitySystem: true,
    traceabilityLevel: TraceabilityLevel.Basic,
    
    // Certification & Land records
    hasLandRecords: true, // Assuming basic land records exist via farmer profiles
    hasThirdPartyCert: false,
    riskAssessmentConducted: true,
    deforestationFreeCert: !anyDeforestation,
    isFarmKnown: true,
    hasSupplierList: true,
  };

  // 4. Calculate Score
  const complianceResult = calculateComplianceScore(formData);

  // 5. Update Shipment
  const { error: updateErr } = await supabase
    .from('shipments')
    .update({
      compliance_score: complianceResult.score,
      risk_level: complianceResult.riskLevel,
    })
    .eq('id', shipmentId);

  if (updateErr) {
    console.error('Failed to update shipment score:', updateErr);
  }

  // 6. Map ComplianceResult to AIResult for the frontend
  const aiResult = {
    headline: complianceResult.score >= 80 ? 'Good Compliance Posture' : complianceResult.score >= 50 ? 'Action Required' : 'Critical Non-Compliance',
    compliance_score: complianceResult.score,
    risk_level: complianceResult.riskLevel,
    summary: `Based on your data, your shipment has a compliance score of ${complianceResult.score}%. ${
      anyDeforestation ? 'Critical deforestation risks were detected.' : 'No critical deforestation risks detected.'
    } ${allHaveGPS ? 'GPS coordinates are well documented.' : 'Some GPS coordinates are missing.'}`,
    action_items: complianceResult.recommendations.map(rec => ({
      priority: rec.priority,
      title: rec.title,
      detail: rec.description,
      deadline: complianceResult.estimatedTime,
    })),
    ready_to_file_dds: complianceResult.score >= 80,
    blocking_issues: complianceResult.gaps.filter(g => g.severity === 'Critical').map(g => g.description),
    positive_signals: complianceResult.strengths,
  };

  return aiResult;
}
