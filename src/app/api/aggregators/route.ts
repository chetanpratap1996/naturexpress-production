import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const { data: aggregators, error } = await supabase
      .from('aggregators')
      .select('*, aggregator_farmers(*), clean_silos(*, silo_intakes(*))')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ aggregators: [], migrationRequired: true, warning: error.message });
    }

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
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const body = await req.json();
    const { action } = body as { action: string };

    if (action === 'create_aggregator') {
      const { name, role, phone, district, state, blindIdMode = true } = body;
      if (!name || !String(name).trim()) {
        return NextResponse.json({ error: 'Aggregator name is required' }, { status: 400 });
      }
      const { data, error } = await supabase
        .from('aggregators')
        .insert({
          user_id: user.id,
          name: String(name).trim(),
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

      if (!aggregatorId || !farmerName || !String(farmerName).trim()) {
        return NextResponse.json({ error: 'aggregatorId and farmerName are required' }, { status: 400 });
      }
      const numLat = Number(lat);
      const numLng = Number(lng);
      if (!Number.isFinite(numLat) || numLat < -90 || numLat > 90 || !Number.isFinite(numLng) || numLng < -180 || numLng > 180) {
        return NextResponse.json({ error: 'Valid GPS latitude and longitude are required' }, { status: 400 });
      }

      // Verify caller owns this aggregator
      const { data: ownerAgg } = await supabase
        .from('aggregators')
        .select('id')
        .eq('id', aggregatorId)
        .eq('user_id', user.id)
        .single();
      if (!ownerAgg) {
        return NextResponse.json({ error: 'Aggregator not found' }, { status: 404 });
      }

      const maskedCode = `FARM-${(state || 'IN').slice(0, 2).toUpperCase()}-${String(Date.now()).slice(-4)}`;
      const { data, error } = await supabase
        .from('aggregator_farmers')
        .insert({
          aggregator_id: aggregatorId,
          masked_code: maskedCode,
          farmer_name: String(farmerName).trim(),
          phone_private: phonePrivate || null,
          cultivator_type: cultivatorType || 'owner',
          landowner_name: landownerName || null,
          survey_number: surveyNumber || null,
          village: village || null,
          district: district || null,
          state: state || null,
          gps_latitude: numLat,
          gps_longitude: numLng,
          land_area_hectares: Math.max(0.01, Number(areaHa || 1.0)),
          geometry_geojson: geometryGeojson || { type: 'Point', coordinates: [numLng, numLat] },
          satellite_status: 'pending', // Must be verified via satellite before EUDR clearance
          annual_yield_cap_kg: Number(annualYieldCapKg || 0),
        })
        .select('*')
        .single();
      if (error) throw error;
      return NextResponse.json({ farmer: data });
    }

    if (action === 'create_silo') {
      const { aggregatorId, siloName, commodity, processingStage, conversionFactor } = body;
      if (!aggregatorId || !siloName || !String(siloName).trim()) {
        return NextResponse.json({ error: 'aggregatorId and siloName are required' }, { status: 400 });
      }

      const { data: ownerAgg } = await supabase
        .from('aggregators')
        .select('id')
        .eq('id', aggregatorId)
        .eq('user_id', user.id)
        .single();
      if (!ownerAgg) {
        return NextResponse.json({ error: 'Aggregator not found' }, { status: 404 });
      }

      const { data, error } = await supabase
        .from('clean_silos')
        .insert({
          aggregator_id: aggregatorId,
          silo_name: String(siloName).trim(),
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
      const weight = Number(rawWeightKg);
      if (!siloId || !aggregatorFarmerId || !Number.isFinite(weight) || weight <= 0) {
        return NextResponse.json({ error: 'siloId, aggregatorFarmerId, and positive rawWeightKg are required' }, { status: 400 });
      }

      const { data: silo, error: sErr } = await supabase
        .from('clean_silos')
        .select('id,aggregator_id,conversion_factor,total_raw_kg,total_converted_kg,status,aggregators!inner(user_id)')
        .eq('id', siloId)
        .eq('aggregators.user_id', user.id)
        .single();
      if (sErr || !silo) {
        return NextResponse.json({ error: 'Silo not found' }, { status: 404 });
      }
      if (silo.status === 'contaminated_locked') {
        return NextResponse.json({ error: 'Silo is locked due to unverified material' }, { status: 400 });
      }

      const { data: farmer, error: fErr } = await supabase
        .from('aggregator_farmers')
        .select('id,aggregator_id,satellite_status,deforestation_detected,annual_yield_cap_kg,allocated_kg_ytd')
        .eq('id', aggregatorFarmerId)
        .eq('aggregator_id', silo.aggregator_id)
        .single();
      if (fErr || !farmer) {
        return NextResponse.json({ error: 'Farmer not found in this aggregator pool' }, { status: 404 });
      }

      const isClean = farmer.satellite_status === 'compliant' && !farmer.deforestation_detected;
      const convertedKg = Math.round(weight * Number(silo.conversion_factor) * 100) / 100;
      const yieldCap = Number(farmer.annual_yield_cap_kg || 0);
      const ytd = Number(farmer.allocated_kg_ytd || 0);
      if (yieldCap > 0 && ytd + convertedKg > yieldCap) {
        return NextResponse.json(
          { error: `Intake exceeds farmer annual yield cap (${(ytd + convertedKg).toFixed(2)} kg > ${yieldCap.toFixed(2)} kg)` },
          { status: 400 }
        );
      }

      const { data: intake, error: iErr } = await supabase
        .from('silo_intakes')
        .insert({
          silo_id: siloId,
          aggregator_farmer_id: aggregatorFarmerId,
          raw_weight_kg: weight,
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
          total_raw_kg: Number(silo.total_raw_kg || 0) + weight,
          total_converted_kg: Number(silo.total_converted_kg || 0) + convertedKg,
          status: isClean ? silo.status : 'contaminated_locked',
        })
        .eq('id', siloId);

      return NextResponse.json({ intake, siloLocked: !isClean });
    }

    if (action === 'allocate_silo_lot') {
      const { siloId, shipmentId, allocatedKg } = body;
      const allocWeight = Number(allocatedKg);
      if (!siloId || !Number.isFinite(allocWeight) || allocWeight <= 0) {
        return NextResponse.json({ error: 'siloId and positive allocatedKg are required' }, { status: 400 });
      }

      const { data: silo, error: sErr } = await supabase
        .from('clean_silos')
        .select('id,total_converted_kg,allocated_kg,status,silo_intakes(aggregator_farmer_id),aggregators!inner(user_id)')
        .eq('id', siloId)
        .eq('aggregators.user_id', user.id)
        .single();
      if (sErr || !silo) {
        return NextResponse.json({ error: 'Silo not found' }, { status: 404 });
      }
      if (silo.status === 'contaminated_locked') {
        return NextResponse.json({ error: 'Cannot allocate from contaminated silo' }, { status: 400 });
      }
      const remaining = Number(silo.total_converted_kg || 0) - Number(silo.allocated_kg || 0);
      if (allocWeight > remaining) {
        return NextResponse.json(
          { error: `Requested ${allocWeight} kg exceeds remaining silo balance (${remaining.toFixed(2)} kg)` },
          { status: 400 }
        );
      }

      if (shipmentId) {
        const { data: shipOwner } = await supabase
          .from('shipments')
          .select('id')
          .eq('id', shipmentId)
          .eq('user_id', user.id)
          .maybeSingle();
        if (!shipOwner) {
          return NextResponse.json({ error: 'Target shipment not found or access denied' }, { status: 404 });
        }
      }

      const farmerIds = Array.from(
        new Set((silo.silo_intakes ?? []).map((x: { aggregator_farmer_id: string }) => x.aggregator_farmer_id))
      );

      const { data: alloc, error: aErr } = await supabase
        .from('lot_allocations')
        .insert({
          silo_id: siloId,
          shipment_id: shipmentId || null,
          exporter_user_id: user.id,
          allocated_kg: allocWeight,
          declaration_in_excess_plots: farmerIds,
        })
        .select('*')
        .single();
      if (aErr) throw aErr;

      await supabase
        .from('clean_silos')
        .update({ allocated_kg: Number(silo.allocated_kg || 0) + allocWeight })
        .eq('id', siloId);

      return NextResponse.json({ allocation: alloc, remainingKg: remaining - allocWeight });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Aggregator operation failed' },
      { status: 500 }
    );
  }
}
