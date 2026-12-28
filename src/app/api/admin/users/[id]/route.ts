import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, classifyEmail } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin(req);
  if ('errorResponse' in admin) return admin.errorResponse;
  const { supabase } = admin;
  const { id } = await context.params;

  try {
    const [authRes, pubRes, shipmentsRes, farmersRes, ddsRes, paymentsRes, auditRes] = await Promise.all([
      supabase.auth.admin.getUserById(id),
      supabase.from('users').select('*').eq('id', id).maybeSingle(),
      supabase.from('shipments').select('id, shipment_name, product_type, destination_country, farmer_count, status, created_at, deleted_at').eq('user_id', id).order('created_at', { ascending: false }).limit(50),
      supabase.from('shipment_farmers').select('id, farmer_name, crop_type, district, state, gps_latitude, gps_longitude, land_area_hectares, satellite_status, created_at, deleted_at').eq('user_id', id).order('created_at', { ascending: false }).limit(100),
      supabase.from('dds_submissions').select('id, shipment_id, status, reference_number, created_at, deleted_at').eq('user_id', id).order('created_at', { ascending: false }).limit(50),
      supabase.from('payments').select('*').eq('user_id', id).order('created_at', { ascending: false }).limit(50),
      supabase.from('audit_log').select('id, action, table_name, record_id, new_values, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(100),
    ]);

    if (authRes.error || !authRes.data?.user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const au = authRes.data.user;
    return NextResponse.json({
      user: {
        id: au.id,
        email: au.email,
        emailType: classifyEmail(au.email),
        emailConfirmed: Boolean(au.email_confirmed_at),
        provider: (au.app_metadata?.provider as string) || 'email',
        createdAt: au.created_at,
        lastSignInAt: au.last_sign_in_at,
        profile: pubRes.data ?? null,
      },
      shipments: shipmentsRes.data ?? [],
      farmers: farmersRes.data ?? [],
      dds: ddsRes.data ?? [],
      payments: paymentsRes.data ?? [],
      auditLog: auditRes.data ?? [],
    });
  } catch (err) {
    console.error('[api/admin/users/[id]] Error:', err);
    return NextResponse.json({ error: 'Failed to load user details' }, { status: 500 });
  }
}
