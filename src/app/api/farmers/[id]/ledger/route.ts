import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

/**
 * Authenticated Farmer Digital Khata Ledger & Kisan Settings API
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { user, supabase: admin } = auth;

  const { id: farmerId } = await context.params;

  const { data: farmer, error: farmerErr } = await admin
    .from('shipment_farmers')
    .select(
      'id, user_id, farmer_name, phone, village, district, state, gps_latitude, gps_longitude, land_area_hectares, plot_number, survey_number, crop_type, satellite_status, deforestation_detected, satellite_checked_at, eudr_tier, eudr_bonus_inr_per_kg, preferred_language, kisan_passport_token, consent_data_privacy'
    )
    .eq('id', farmerId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (farmerErr) {
    return NextResponse.json({ error: farmerErr.message }, { status: 500 });
  }
  if (!farmer) {
    return NextResponse.json({ error: 'Farmer not found' }, { status: 404 });
  }

  // Auto-ensure kisan_passport_token exists
  let kisanToken = farmer.kisan_passport_token;
  if (!kisanToken) {
    kisanToken = crypto.randomUUID().replace(/-/g, '').slice(0, 24);
    await admin
      .from('shipment_farmers')
      .update({ kisan_passport_token: kisanToken })
      .eq('id', farmer.id)
      .eq('user_id', user.id);
    farmer.kisan_passport_token = kisanToken;
  }

  const { data: ledger, error: ledgerErr } = await admin
    .from('farmer_ledger_entries')
    .select('*')
    .eq('farmer_id', farmer.id)
    .eq('user_id', user.id)
    .order('recorded_at', { ascending: false })
    .limit(100);

  if (ledgerErr) {
    return NextResponse.json({ error: ledgerErr.message }, { status: 500 });
  }

  return NextResponse.json({ farmer, ledger: ledger || [] });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { user, supabase: admin } = auth;

  const { id: farmerId } = await context.params;
  const body = await req.json();

  const { data: farmer } = await admin
    .from('shipment_farmers')
    .select('id, user_id, crop_type, eudr_bonus_inr_per_kg')
    .eq('id', farmerId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!farmer) {
    return NextResponse.json({ error: 'Farmer not found' }, { status: 404 });
  }

  const entryType = body.entry_type === 'harvest' ? 'harvest' : 'sale';
  const quantityKg = Math.max(0, Number(body.quantity_kg || 0));
  const rateInr = entryType === 'sale' ? Math.max(0, Number(body.rate_inr_per_kg || 0)) : 0;
  const bonusInr =
    entryType === 'sale'
      ? Math.max(0, Number(body.bonus_inr_per_kg ?? farmer.eudr_bonus_inr_per_kg ?? 0))
      : 0;
  const totalAmount =
    entryType === 'harvest'
      ? 0
      : body.total_amount_inr !== undefined && body.total_amount_inr !== null
        ? Number(body.total_amount_inr)
        : Number((quantityKg * (rateInr + bonusInr)).toFixed(2));

  const { data: inserted, error } = await admin
    .from('farmer_ledger_entries')
    .insert({
      user_id: user.id,
      farmer_id: farmerId,
      entry_type: entryType,
      season: body.season || null,
      crop_name: String(body.crop_name || farmer.crop_type || 'Plantation Crop').trim(),
      quantity_kg: quantityKg,
      rate_inr_per_kg: rateInr,
      bonus_inr_per_kg: bonusInr,
      total_amount_inr: totalAmount,
      buyer_name: body.buyer_name || null,
      payment_status: ['paid', 'pending', 'partial'].includes(body.payment_status)
        ? body.payment_status
        : entryType === 'harvest'
          ? 'paid'
          : 'paid',
      source_channel: body.source_channel || 'dashboard',
      receipt_number: body.receipt_number || `NX-${Date.now().toString(36).toUpperCase()}`,
      notes: body.notes || null,
      recorded_at: body.recorded_at || new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ entry: inserted }, { status: 201 });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { user, supabase: admin } = auth;

  const { id: farmerId } = await context.params;
  const body = await req.json();

  const updates: Record<string, unknown> = {};
  if (typeof body.preferred_language === 'string') updates.preferred_language = body.preferred_language;
  if (body.eudr_bonus_inr_per_kg !== undefined) {
    updates.eudr_bonus_inr_per_kg = Math.max(0, Number(body.eudr_bonus_inr_per_kg || 0));
  }
  if (typeof body.consent_data_privacy === 'boolean') {
    updates.consent_data_privacy = body.consent_data_privacy;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
  }

  const { data, error } = await admin
    .from('shipment_farmers')
    .update(updates)
    .eq('id', farmerId)
    .eq('user_id', user.id)
    .select('id, preferred_language, eudr_tier, eudr_bonus_inr_per_kg, consent_data_privacy')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ farmer: data });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { user, supabase: admin } = auth;

  const { id: farmerId } = await context.params;
  const { searchParams } = new URL(req.url);
  const entryId = searchParams.get('entryId');
  if (!entryId) {
    return NextResponse.json({ error: 'Missing entryId' }, { status: 400 });
  }
  const { data: prevEntry } = await admin
    .from('farmer_ledger_entries')
    .select('*')
    .eq('id', entryId)
    .eq('farmer_id', farmerId)
    .eq('user_id', user.id)
    .maybeSingle();

  const { error } = await admin
    .from('farmer_ledger_entries')
    .delete()
    .eq('id', entryId)
    .eq('farmer_id', farmerId)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (prevEntry) {
    await admin.from('audit_log').insert({
      user_id: user.id,
      action: 'LEDGER_ENTRY_DELETED',
      table_name: 'farmer_ledger_entries',
      record_id: entryId,
      old_values: prevEntry,
    }).then(() => {}, () => {});
  }

  return NextResponse.json({ deleted: true });
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { user, supabase: admin } = auth;

  const { id: farmerId } = await context.params;
  const body = await req.json();
  const entryId = body.entryId as string | undefined;
  if (!entryId) {
    return NextResponse.json({ error: 'Missing entryId' }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (['paid', 'pending', 'partial'].includes(body.payment_status)) {
    updates.payment_status = body.payment_status;
  }
  if (typeof body.buyer_name === 'string') {
    updates.buyer_name = body.buyer_name.trim() || null;
  }
  if (body.quantity_kg !== undefined || body.rate_inr_per_kg !== undefined || body.bonus_inr_per_kg !== undefined) {
    const { data: existing } = await admin
      .from('farmer_ledger_entries')
      .select('entry_type, quantity_kg, rate_inr_per_kg, bonus_inr_per_kg')
      .eq('id', entryId)
      .eq('farmer_id', farmerId)
      .eq('user_id', user.id)
      .maybeSingle();
    if (!existing) {
      return NextResponse.json({ error: 'Ledger entry not found' }, { status: 404 });
    }
    const qty = body.quantity_kg !== undefined ? Math.max(0, Number(body.quantity_kg)) : Number(existing.quantity_kg || 0);
    const rate = body.rate_inr_per_kg !== undefined ? Math.max(0, Number(body.rate_inr_per_kg)) : Number(existing.rate_inr_per_kg || 0);
    const bonus = body.bonus_inr_per_kg !== undefined ? Math.max(0, Number(body.bonus_inr_per_kg)) : Number(existing.bonus_inr_per_kg || 0);
    updates.quantity_kg = qty;
    if (existing.entry_type === 'sale') {
      updates.rate_inr_per_kg = rate;
      updates.bonus_inr_per_kg = bonus;
      updates.total_amount_inr = Number((qty * (rate + bonus)).toFixed(2));
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
  }

  const { data: oldEntry } = await admin
    .from('farmer_ledger_entries')
    .select('*')
    .eq('id', entryId)
    .eq('farmer_id', farmerId)
    .eq('user_id', user.id)
    .maybeSingle();

  const { data, error } = await admin
    .from('farmer_ledger_entries')
    .update(updates)
    .eq('id', entryId)
    .eq('farmer_id', farmerId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await admin.from('audit_log').insert({
    user_id: user.id,
    action: 'LEDGER_ENTRY_UPDATED',
    table_name: 'farmer_ledger_entries',
    record_id: entryId,
    old_values: oldEntry ?? null,
    new_values: data,
  }).then(() => {}, () => {});

  return NextResponse.json({ entry: data });
}
