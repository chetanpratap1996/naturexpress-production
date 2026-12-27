import type { SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';
import { autoHealGeometry, type EUDRGeometry } from './geojsonUtils';
import { analyzeAndScoreShipment } from './shipmentScorer';
import { generateTracesXML, generateTracesGeoJSON } from './tracesXMLGenerator';
import { inferHsCodeFromProduct } from './eudrCatalog';

export interface AutoDraftResult {
  shipmentId: string;
  score: number;
  readyToFileDds: boolean;
  autoDrafted: boolean;
  alreadyExists?: boolean;
  ddsId?: string;
  referenceNumber?: string;
  blockingIssues?: string[];
}

/**
 * Silently heals any malformed GeoJSON geometries (swapped lat/lng, unclosed rings,
 * bow-tie intersections) on the given farmer IDs and updates their centroids/areas.
 */
export async function autoHealFarmerIds(
  supabase: SupabaseClient,
  farmerIds: string[],
  userId?: string
): Promise<number> {
  if (farmerIds.length === 0) return 0;

  let query = supabase
    .from('shipment_farmers')
    .select('id, geometry_geojson, land_area_hectares')
    .in('id', farmerIds)
    .not('geometry_geojson', 'is', null)
    .is('deleted_at', null);

  if (userId) {
    query = query.eq('user_id', userId);
  }

  const { data: rows } = await query;

  let healedCount = 0;
  for (const row of rows ?? []) {
    try {
      const healed = autoHealGeometry(row.geometry_geojson as EUDRGeometry);
      if (healed.fixesApplied.length > 0) {
        let updateQuery = supabase
          .from('shipment_farmers')
          .update({
            geometry_geojson: healed.geometry,
            geometry_type: healed.geometry.type,
            gps_latitude: healed.centroid.lat,
            gps_longitude: healed.centroid.lng,
            land_area_hectares: healed.areaHa || row.land_area_hectares,
          })
          .eq('id', row.id);
        if (userId) {
          updateQuery = updateQuery.eq('user_id', userId);
        }
        await updateQuery;
        healedCount++;
      }
    } catch {
      // Never block batch processing on a single malformed record
    }
  }
  return healedCount;
}

/**
 * Recalculates shipment totals, updates its EUDR compliance score, and automatically
 * drafts a TRACES NT XML + GeoJSON + Compliance Passport DDS if the shipment is ready.
 */
export async function autoScoreAndDraftShipment(
  supabase: SupabaseClient,
  shipmentId: string,
  userId: string
): Promise<AutoDraftResult> {
  // Sync farmer_count and total_land_area from active plots
  const { data: plotStats } = await supabase
    .from('shipment_farmers')
    .select('land_area_hectares')
    .eq('shipment_id', shipmentId)
    .is('deleted_at', null);

  if (plotStats) {
    const totalArea = plotStats.reduce(
      (sum, p) => sum + Number(p.land_area_hectares || 0),
      0
    );
    await supabase
      .from('shipments')
      .update({
        farmer_count: plotStats.length,
        total_land_area: totalArea,
        updated_at: new Date().toISOString(),
      })
      .eq('id', shipmentId)
      .eq('user_id', userId);
  }

  const scoreResult = await analyzeAndScoreShipment(shipmentId, userId);

  if (!scoreResult.ready_to_file_dds) {
    return {
      shipmentId,
      score: scoreResult.compliance_score,
      readyToFileDds: false,
      autoDrafted: false,
      blockingIssues: scoreResult.blocking_issues,
    };
  }

  // Skip if an active EU Filing already exists for this shipment
  const { data: existingDDS } = await supabase
    .from('dds_submissions')
    .select('id, reference_number')
    .eq('shipment_id', shipmentId)
    .eq('user_id', userId)
    .is('deleted_at', null)
    .limit(1)
    .maybeSingle();

  if (existingDDS) {
    return {
      shipmentId,
      score: scoreResult.compliance_score,
      readyToFileDds: true,
      autoDrafted: false,
      alreadyExists: true,
      ddsId: existingDDS.id,
      referenceNumber: existingDDS.reference_number,
    };
  }

  const [{ data: shipment }, { data: profile }, { data: farmers }] = await Promise.all([
    supabase.from('shipments').select('*').eq('id', shipmentId).eq('user_id', userId).single(),
    supabase
      .from('users')
      .select('company_name, company_eori, company_city, company_state')
      .eq('id', userId)
      .single(),
    supabase
      .from('shipment_farmers')
      .select('*')
      .eq('shipment_id', shipmentId)
      .is('deleted_at', null),
  ]);

  if (!shipment || !farmers || farmers.length === 0) {
    return {
      shipmentId,
      score: scoreResult.compliance_score,
      readyToFileDds: false,
      autoDrafted: false,
    };
  }

  const referenceNumber = `DDS-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
  const hsCode = inferHsCodeFromProduct(shipment.product_type);
  const netMass = Number(shipment.net_mass_kg || 0);

  const tracesInput = {
    companyName: profile?.company_name || 'Exporter',
    companyAddress: [profile?.company_city, profile?.company_state, 'India']
      .filter(Boolean)
      .join(', '),
    operatorEORI: profile?.company_eori || undefined,
    productType: shipment.product_type || 'Coffee',
    hsCode,
    netMass,
    originCountry: 'IN',
    dateOfProduction: new Date().toISOString().split('T')[0],
    referenceNumber,
    buyerName: 'EU Importer (Pending Details)',
    buyerCountry: shipment.destination_country || 'Germany',
    farmers,
  };

  const xml = generateTracesXML(tracesInput);
  const geojson = generateTracesGeoJSON(tracesInput);
  const passportToken = randomUUID();

  let { data: created, error: insertErr } = await supabase
    .from('dds_submissions')
    .insert({
      user_id: userId,
      shipment_id: shipmentId,
      reference_number: referenceNumber,
      hs_code: hsCode,
      net_mass_kg: netMass,
      buyer_name: tracesInput.buyerName,
      buyer_country: tracesInput.buyerCountry,
      xml_content: xml,
      geojson_payload: geojson,
      passport_token: passportToken,
      status: 'Draft',
      updated_at: new Date().toISOString(),
    })
    .select('id, reference_number')
    .single();

  if (
    insertErr &&
    (insertErr.message?.includes('geojson_payload') ||
      insertErr.message?.includes('passport_token'))
  ) {
    const retry = await supabase
      .from('dds_submissions')
      .insert({
        user_id: userId,
        shipment_id: shipmentId,
        reference_number: referenceNumber,
        hs_code: hsCode,
        net_mass_kg: netMass,
        buyer_name: tracesInput.buyerName,
        buyer_country: tracesInput.buyerCountry,
        xml_content: xml,
        status: 'Draft',
        updated_at: new Date().toISOString(),
      })
      .select('id, reference_number')
      .single();
    created = retry.data;
    insertErr = retry.error;
  }

  if (insertErr || !created) {
    throw new Error(insertErr?.message || 'Failed to auto-draft EU Filing');
  }

  // Best-effort audit log
  await supabase
    .from('audit_log')
    .insert({
      user_id: userId,
      action: 'DDS_AUTO_DRAFTED',
      table_name: 'dds_submissions',
      record_id: created.id,
      new_values: { shipment_id: shipmentId, reference_number: created.reference_number },
    })
    .then(
      () => {},
      () => {}
    );

  return {
    shipmentId,
    score: scoreResult.compliance_score,
    readyToFileDds: true,
    autoDrafted: true,
    ddsId: created.id,
    referenceNumber: created.reference_number,
  };
}

/**
 * Finds all distinct shipments belonging to the given farmer IDs and runs
 * autoScoreAndDraftShipment on each in the background.
 */
export async function autoScoreAndDraftForFarmers(
  supabase: SupabaseClient,
  userId: string,
  farmerIds: string[]
): Promise<{ shipmentsUpdated: number; autoDraftedDds: number }> {
  if (farmerIds.length === 0) return { shipmentsUpdated: 0, autoDraftedDds: 0 };

  const { data: rows } = await supabase
    .from('shipment_farmers')
    .select('shipment_id')
    .in('id', farmerIds)
    .eq('user_id', userId)
    .is('deleted_at', null);

  const shipmentIds = Array.from(
    new Set((rows ?? []).map((r) => r.shipment_id).filter(Boolean) as string[])
  );
  if (shipmentIds.length === 0) return { shipmentsUpdated: 0, autoDraftedDds: 0 };

  const results = await Promise.allSettled(
    shipmentIds.map((sid) => autoScoreAndDraftShipment(supabase, sid, userId))
  );

  let shipmentsUpdated = 0;
  let autoDraftedDds = 0;
  for (const res of results) {
    if (res.status === 'fulfilled') {
      shipmentsUpdated++;
      if (res.value.autoDrafted) autoDraftedDds++;
    }
  }

  return { shipmentsUpdated, autoDraftedDds };
}
