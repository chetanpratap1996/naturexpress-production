import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { compileRegulationPayload, type CompilerTarget } from '@/lib/regulatoryCompiler';
import { inferHsCodeFromProduct } from '@/lib/eudrCatalog';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const { shipmentId, target = 'eu_dpp_jsonld' } = (await req.json()) as {
      shipmentId?: string;
      target?: CompilerTarget;
    };

    if (!shipmentId) {
      return NextResponse.json({ error: 'shipmentId is required' }, { status: 400 });
    }

    const [{ data: shipment, error: shipErr }, { data: profile }, { data: farmers }, { data: dds }] =
      await Promise.all([
        supabase.from('shipments').select('*').eq('id', shipmentId).eq('user_id', user.id).single(),
        supabase.from('users').select('company_name, company_eori').eq('id', user.id).single(),
        supabase.from('shipment_farmers').select('*').eq('shipment_id', shipmentId).is('deleted_at', null),
        supabase
          .from('dds_submissions')
          .select('reference_number, traces_reference_number, audit_bundle_hash, net_mass_kg')
          .eq('shipment_id', shipmentId)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

    if (shipErr || !shipment) {
      return NextResponse.json({ error: 'Shipment not found' }, { status: 404 });
    }

    const compiled = compileRegulationPayload(target, {
      referenceNumber: dds?.reference_number || `SHIP-${shipmentId.slice(0, 8)}`,
      tracesReferenceNumber: dds?.traces_reference_number ?? null,
      exporterName: profile?.company_name || 'Exporter',
      exporterCountry: 'IN',
      exporterEori: profile?.company_eori ?? null,
      buyerName: 'EU Importer',
      buyerCountry: shipment.destination_country || 'DE',
      productType: shipment.product_type || 'Coffee',
      hsCode: inferHsCodeFromProduct(shipment.product_type || 'Coffee'),
      netMassKg: Number(dds?.net_mass_kg || Math.round(Number(shipment.total_land_area || 1) * 850)),
      auditSealHash: dds?.audit_bundle_hash ?? null,
      farmers: farmers ?? [],
    });

    return NextResponse.json({ target, compiled });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Compiler export failed' },
      { status: 500 }
    );
  }
}
