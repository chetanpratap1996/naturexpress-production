import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { analyzeAndScoreShipment } from '@/lib/shipmentScorer';
import { generateTracesXML, generateTracesGeoJSON } from '@/lib/tracesXMLGenerator';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase admin credentials not configured');
  return createClient(url, key);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.slice(7);
    const supabase = getSupabaseAdmin();

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: shipmentId } = await params;
    const scoreResult = await analyzeAndScoreShipment(shipmentId, user.id);

    if (!scoreResult.ready_to_file_dds) {
      return NextResponse.json({
        autoDrafted: false,
        score: scoreResult.compliance_score,
        blocking_issues: scoreResult.blocking_issues,
      });
    }

    // Check if an EU Filing already exists for this shipment
    const { data: existingDDS } = await supabase
      .from('dds_submissions')
      .select('id, reference_number')
      .eq('shipment_id', shipmentId)
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .limit(1)
      .maybeSingle();

    if (existingDDS) {
      return NextResponse.json({
        autoDrafted: false,
        alreadyExists: true,
        ddsId: existingDDS.id,
        referenceNumber: existingDDS.reference_number,
        score: scoreResult.compliance_score,
      });
    }

    const [{ data: shipment }, { data: profile }, { data: farmers }] = await Promise.all([
      supabase.from('shipments').select('*').eq('id', shipmentId).single(),
      supabase.from('users').select('company_name, company_eori, company_city, company_state').eq('id', user.id).single(),
      supabase.from('shipment_farmers').select('*').eq('shipment_id', shipmentId).is('deleted_at', null),
    ]);

    if (!shipment || !farmers) {
      return NextResponse.json({ error: 'Shipment data not found' }, { status: 404 });
    }

    const referenceNumber = `DDS-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    const hsCode = shipment.product_type?.toLowerCase().includes('cocoa')
      ? '1801.00'
      : shipment.product_type?.toLowerCase().includes('soy')
        ? '1201.90'
        : '0901.11';

    const tracesInput = {
      companyName: profile?.company_name || 'Exporter',
      companyAddress: [profile?.company_city, profile?.company_state, 'India'].filter(Boolean).join(', '),
      operatorEORI: profile?.company_eori || undefined,
      productType: shipment.product_type || 'Coffee',
      hsCode,
      netMass: Number(shipment.net_mass_kg || 0),
      originCountry: 'IN',
      dateOfProduction: new Date().toISOString().split('T')[0],
      referenceNumber,
      buyerName: 'EU Importer (Pending Details)',
      buyerCountry: shipment.destination_country || 'Germany',
      farmers,
    };

    const xml = generateTracesXML(tracesInput);
    const geojson = generateTracesGeoJSON(tracesInput);
    const passportToken = crypto.randomUUID();

    let { data: created, error: insertErr } = await supabase
      .from('dds_submissions')
      .insert({
        user_id: user.id,
        shipment_id: shipmentId,
        reference_number: referenceNumber,
        hs_code: hsCode,
        net_mass_kg: tracesInput.netMass,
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

    if (insertErr && (insertErr.message?.includes('geojson_payload') || insertErr.message?.includes('passport_token'))) {
      const retry = await supabase
        .from('dds_submissions')
        .insert({
          user_id: user.id,
          shipment_id: shipmentId,
          reference_number: referenceNumber,
          hs_code: hsCode,
          net_mass_kg: tracesInput.netMass,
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
      return NextResponse.json({ error: insertErr?.message || 'Failed to auto-draft filing' }, { status: 500 });
    }

    return NextResponse.json({
      autoDrafted: true,
      ddsId: created.id,
      referenceNumber: created.reference_number,
      passportToken,
      score: scoreResult.compliance_score,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
