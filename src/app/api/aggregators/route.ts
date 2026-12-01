import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase configuration missing');
  return createClient(url, key);
}

export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get('userId');
    if (!userId) return NextResponse.json({ error: 'userId is required' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { data: aggregators, error } = await supabase
      .from('aggregators')
      .select('*, aggregator_farmers(*), clean_silos(*, silo_intakes(*))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      // Graceful response if migration hasn't been applied yet
      return NextResponse.json({ aggregators: [], migrationRequired: true, warning: error.message });
    }

    // Apply Blind-ID masking when blind_id_mode is true
    const sanitized = (aggregators ?? []).map((agg) => {
      if (!agg.blind_id_mode) return agg;
      return {
        ...agg,
        aggregator_farmers: (agg.aggregator_farmers ?? []).map((f: Record<string, unknown>) => ({
          ...f,
          phone_private: f.phone_private ? '••••••' + String(f.phone_private).slice(-4) : null,
          display_label: `${f.masked_code} (Blind-ID Protected)`,
        })),
      };
    });

    return NextResponse.json({ aggregators: sanitized });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch aggregators' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body as { action: string };
    const supabase = getSupabaseAdmin();

    if (action === 'create_aggregator') {
      const { userId, name, role, phone, district, state, blindIdMode = true } = body;
      const { data, error } = await supabase
        .from('aggregators')
        .insert({
          user_id: userId,
          name,
          role: role || 'mandi_aggregator',
          phone: phone || null,
          district: district || null,
          state: state || null,
          blind_id_mode: Boolean(blindIdMode),
        })
        .select('*')
        .single();
      if (error) throw error;
      return NextResponse.json({ aggregator: data });
    }

    if (action === 'add_farmer_to_pool') {
      const {
        aggregatorId, farmerName, phonePrivate, cultivatorType, landownerName,
        surveyNumber, village, district, state, lat, lng, areaHa, geometryGeojson,
        annualYieldCapKg,
      } = body;
      const maskedCode = `FARM-${(state || 'IN').slice(0, 2).toUpperCase()}-${String(Date.now()).slice(-4)}`;
      const { data, error } = await supabase
        .from('aggregator_farmers')
        .insert({
          aggregator_id: aggregatorId,
          masked_code: maskedCode,
          farmer_name: farmerName,
          phone_private: phonePrivate || null,
          cultivator_type: cultivatorType || 'owner',
          landowner_name: landownerName || null,
          survey_number: surveyNumber || null,
          village: village || null,
          district: district || null,
          state: state || null,
          gps_latitude: Number(lat),
          gps_longitude: Number(lng),
          land_area_hectares: Number(areaHa || 1.0),
          geometry_geojson: geometryGeojson || { type: 'Point', coordinates: [Number(lng), Number(lat)] },
          satellite_status: 'compliant', // Pre-screened or pending verification
          annual_yield_cap_kg: Number(annualYieldCapKg || 0),
        })
        .select('*')
        .single();
      if (error) throw error;
      return NextResponse.json({ farmer: data });
    }

    if (action === 'create_silo') {
      const { aggregatorId, siloName, commodity, processingStage, conversionFactor } = body;
      const { data, error } = await supabase
        .from('clean_silos')
        .insert({
          aggregator_id: aggregatorId,
          silo_name: siloName,
          commodity: commodity || 'Coffee',
          processing_stage: processingStage || 'green_bean',
          conversion_factor: Number(conversionFactor || 1.0),
        })
        .select('*')
        .single();
      if (error) throw error;
      return NextResponse.json({ silo: data });
    }

    if (action === 'log_silo_intake') {
      const { siloId, aggregatorFarmerId, rawWeightKg, weighbridgeRef } = body;
      const { data: silo, error: sErr } = await supabase
        .from('clean_silos')
        .select('id,conversion_factor,total_raw_kg,total_converted_kg,status')
        .eq('id', siloId)
        .single();
      if (sErr || !silo) throw new Error('Silo not found');
      if (silo.status === 'contaminated_locked') {
        return NextResponse.json({ error: 'Silo is locked due to unverified material' }, { status: 400 });
      }

      const { data: farmer, error: fErr } = await supabase
        .from('aggregator_farmers')
        .select('id,satellite_status,deforestation_detected')
        .eq('id', aggregatorFarmerId)
        .single();
      if (fErr || !farmer) throw new Error('Farmer not found in catchment pool');

      const isClean = farmer.satellite_status === 'compliant' && !farmer.deforestation_detected;
      const convertedKg = Math.round(Number(rawWeightKg) * Number(silo.conversion_factor) * 100) / 100;

      const { data: intake, error: iErr } = await supabase
        .from('silo_intakes')
        .insert({
          silo_id: siloId,
          aggregator_farmer_id: aggregatorFarmerId,
          raw_weight_kg: Number(rawWeightKg),
          converted_weight_kg: convertedKg,
          weighbridge_ref: weighbridgeRef || null,
          verified_clean: isClean,
        })
        .select('*')
        .single();
      if (iErr) throw iErr;

      await supabase
        .from('clean_silos')
        .update({
          total_raw_kg: Number(silo.total_raw_kg || 0) + Number(rawWeightKg),
          total_converted_kg: Number(silo.total_converted_kg || 0) + convertedKg,
          status: isClean ? silo.status : 'contaminated_locked',
        })
        .eq('id', siloId);

      return NextResponse.json({ intake, siloLocked: !isClean });
    }

    if (action === 'allocate_silo_lot') {
      const { siloId, shipmentId, exporterUserId, allocatedKg } = body;
      const { data: silo, error: sErr } = await supabase
        .from('clean_silos')
        .select('id,total_converted_kg,allocated_kg,status,silo_intakes(aggregator_farmer_id)')
        .eq('id', siloId)
        .single();
      if (sErr || !silo) throw new Error('Silo not found');
      if (silo.status === 'contaminated_locked') {
        return NextResponse.json({ error: 'Cannot allocate from contaminated silo' }, { status: 400 });
      }
      const remaining = Number(silo.total_converted_kg || 0) - Number(silo.allocated_kg || 0);
      if (Number(allocatedKg) > remaining) {
        return NextResponse.json(
          { error: `Requested ${allocatedKg} kg exceeds remaining silo balance (${remaining.toFixed(2)} kg)` },
          { status: 400 }
        );
      }

      const farmerIds = Array.from(
        new Set((silo.silo_intakes ?? []).map((x: { aggregator_farmer_id: string }) => x.aggregator_farmer_id))
      );

      const { data: alloc, error: aErr } = await supabase
        .from('lot_allocations')
        .insert({
          silo_id: siloId,
          shipment_id: shipmentId || null,
          exporter_user_id: exporterUserId,
          allocated_kg: Number(allocatedKg),
          declaration_in_excess_plots: farmerIds,
        })
        .select('*')
        .single();
      if (aErr) throw aErr;

      await supabase
        .from('clean_silos')
        .update({ allocated_kg: Number(silo.allocated_kg || 0) + Number(allocatedKg) })
        .eq('id', siloId);

      return NextResponse.json({ allocation: alloc, remainingKg: remaining - Number(allocatedKg) });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Aggregator operation failed' },
      { status: 500 }
    );
  }
}
