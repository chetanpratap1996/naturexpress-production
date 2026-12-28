import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/apiAuth';
import { buildEudrGeoJSON } from '@/lib/geojsonUtils';
import { buildCryptographicAuditBundle } from '@/lib/auditLocker';
import { checkRateLimit } from '@/lib/rateLimit';

function parseFarmersFromXml(xml: string | null) {
  if (!xml) return [];
  const farmers: Array<{
    id: string;
    farmer_name: string;
    village: string | null;
    district: string | null;
    state: string | null;
    gps_latitude: number;
    gps_longitude: number;
    land_area_hectares: number;
    satellite_status: string;
    deforestation_detected: boolean;
    satellite_checked_at: string | null;
    geometry_geojson: null;
    crop_type: string | null;
  }> = [];

  const blocks = xml.match(/<farmer>[\s\S]*?<\/farmer>/g) ?? [];
  blocks.forEach((b, idx) => {
    const tag = (name: string) => {
      const m = b.match(new RegExp(`<${name}>([\\s\\S]*?)<\\/${name}>`));
      return m ? m[1].trim() : '';
    };
    const lat = parseFloat(tag('latitude'));
    const lng = parseFloat(tag('longitude'));
    const area = parseFloat(tag('areaHectares'));
    if (!isNaN(lat) && !isNaN(lng)) {
      farmers.push({
        id: `xml-farmer-${idx}`,
        farmer_name: tag('name') || `Plot #${idx + 1}`,
        village: tag('village') || null,
        district: tag('district') || null,
        state: tag('state') || null,
        gps_latitude: lat,
        gps_longitude: lng,
        land_area_hectares: isNaN(area) ? 0 : area,
        satellite_status: tag('satelliteStatus') || 'pending',
        deforestation_detected: tag('deforestationDetected') === 'true',
        satellite_checked_at: null,
        geometry_geojson: null,
        crop_type: null,
      });
    }
  });
  return farmers;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rl = checkRateLimit(`passport:${ip}`, 60, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const { token } = await params;
    if (!token || !/^[A-Za-z0-9_-]{8,128}$/.test(token)) {
      return NextResponse.json({ error: 'Invalid passport token' }, { status: 400 });
    }

    // Permanent, zero-DB-dependency sample demo passport for live 10-minute walkthroughs.
    // Explicitly labelled as DEMO PREVIEW so sample data never masquerades as live satellite output.
    if (token === 'demo-eudr-passport-2026') {
      const demoFarmers = [
        {
          id: 'demo-plot-coffee-1',
          farmer_name: 'Kaveri Shade-Coffee Estate (Sample)',
          village: 'Aldur',
          district: 'Chikmagalur',
          state: 'Karnataka',
          gps_latitude: 13.3161,
          gps_longitude: 75.772,
          land_area_hectares: 5.4,
          satellite_status: 'compliant',
          deforestation_detected: false,
          satellite_checked_at: null,
          geometry_geojson: {
            type: 'Polygon' as const,
            coordinates: [
              [
                [75.7705, 13.3150],
                [75.7735, 13.3150],
                [75.7735, 13.3172],
                [75.7705, 13.3172],
                [75.7705, 13.3150],
              ],
            ],
          },
          crop_type: 'Shade Coffee',
        },
        {
          id: 'demo-plot-rubber-2',
          farmer_name: 'Pala Smallholder Rubber Plot (Sample)',
          village: 'Pala',
          district: 'Kottayam',
          state: 'Kerala',
          gps_latitude: 9.7138,
          gps_longitude: 76.6836,
          land_area_hectares: 2.3,
          satellite_status: 'compliant',
          deforestation_detected: false,
          satellite_checked_at: null,
          geometry_geojson: null,
          crop_type: 'Rubber',
        },
        {
          id: 'demo-plot-wood-3',
          farmer_name: 'Kaylana Agro-Forest Timber Lot (Sample)',
          village: 'Kaylana',
          district: 'Jodhpur',
          state: 'Rajasthan',
          gps_latitude: 26.2712,
          gps_longitude: 72.9685,
          land_area_hectares: 3.1,
          satellite_status: 'compliant',
          deforestation_detected: false,
          satellite_checked_at: null,
          geometry_geojson: null,
          crop_type: 'Wood / Furniture',
        },
      ];
      const demoGeojson = buildEudrGeoJSON(demoFarmers, 'IN');
      const demoXml = `<?xml version="1.0" encoding="UTF-8"?>\n<DueDiligenceStatement xmlns="urn:eu:europa:ec:traces:eudr:dds:v1">\n  <Header>\n    <DocumentId>DEMO-DDS-2026-001</DocumentId>\n    <Regulation>EU 2023/1115</Regulation>\n    <Mode>SAMPLE_PREVIEW_ONLY</Mode>\n  </Header>\n  <Product>\n    <Description>Shade-Grown Arabica Coffee (Sample Demo)</Description>\n    <HSCode>0901.11</HSCode>\n    <NetMass unit="kg">12400</NetMass>\n    <CountryOfProduction>IN</CountryOfProduction>\n  </Product>\n</DueDiligenceStatement>`;

      return NextResponse.json({
        passport: {
          is_demo_preview: true,
          reference_number: 'DEMO-DDS-2026-001',
          traces_reference_number: null,
          status: 'demo_preview',
          hs_code: '0901.11',
          net_mass_kg: 12400,
          invoice_number: 'SAMPLE-INV-2026',
          buyer_name: 'Hamburg Specialty Coffee GmbH (Sample)',
          buyer_country: 'DE',
          created_at: new Date().toISOString(),
          xml_content: demoXml,
          operator: {
            company_name: 'DEMO — Kaveri Agro Exports',
            location: 'Chikmagalur, Karnataka, India',
            eori: null,
          },
          farmers: demoFarmers,
          geojson: demoGeojson,
          eu_buyer_handoff: {
            downstreamPassThroughEligible: false,
            regulationBasis: 'Regulation (EU) 2025/2650 & Implementing Regulation (EU) 2025/1093',
            instructions:
              'SAMPLE DEMO PREVIEW: Download the RFC 7946 GeoJSON, DDS XML, and Audit Dossier PDF to preview the EU Buyer Handoff package.',
          },
        },
      });
    }

    const supabase = getSupabaseAdmin();

    // Lookup strictly by unguessable passport_token (no fallback to predictable reference_number)
    const { data: dds, error } = await supabase
      .from('dds_submissions')
      .select('*')
      .eq('passport_token', token)
      .is('deleted_at', null)
      .maybeSingle();

    if (error || !dds) {
      return NextResponse.json({ error: 'EUDR Passport not found' }, { status: 404 });
    }

    // Operator query with graceful fallback if company_eori column is not yet migrated
    let operatorRes = await supabase
      .from('users')
      .select('company_name, company_city, company_state, company_eori')
      .eq('id', dds.user_id)
      .single();
    if (operatorRes.error && operatorRes.error.message?.includes('company_eori')) {
      const fallbackOp = await supabase
        .from('users')
        .select('company_name, company_city, company_state')
        .eq('id', dds.user_id)
        .single();
      operatorRes = {
        ...fallbackOp,
        data: fallbackOp.data ? { ...fallbackOp.data, company_eori: null } : null,
      } as typeof operatorRes;
    }

    // Farmers query with graceful fallback if geometry_geojson column is not yet migrated
    let safeFarmers: ReturnType<typeof parseFarmersFromXml> = [];
    if (dds.shipment_id) {
      const farmersRes = await supabase
        .from('shipment_farmers')
        .select('id, farmer_name, village, district, state, gps_latitude, gps_longitude, land_area_hectares, satellite_status, deforestation_detected, satellite_checked_at, geometry_geojson, crop_type')
        .eq('shipment_id', dds.shipment_id)
        .is('deleted_at', null);

      if (farmersRes.error && farmersRes.error.message?.includes('geometry_geojson')) {
        const fallbackFarmers = await supabase
          .from('shipment_farmers')
          .select('id, farmer_name, village, district, state, gps_latitude, gps_longitude, land_area_hectares, satellite_status, deforestation_detected, satellite_checked_at, crop_type')
          .eq('shipment_id', dds.shipment_id)
          .is('deleted_at', null);
        safeFarmers = (fallbackFarmers.data ?? []).map(f => ({ ...f, geometry_geojson: null }));
      } else {
        safeFarmers = (farmersRes.data ?? []) as typeof safeFarmers;
      }
    }

    if (safeFarmers.length === 0 && dds.xml_content) {
      safeFarmers = parseFarmersFromXml(dds.xml_content);
    }

    // Never fabricate net mass from land area; preserve explicit value or 0 (missing)
    const netMassKg = Number(dds.net_mass_kg || 0);

    const operator = operatorRes.data;
    const geojson = dds.geojson_payload || buildEudrGeoJSON(safeFarmers, 'IN');
    const auditSeal = buildCryptographicAuditBundle({
      ddsId: dds.id,
      shipmentId: dds.shipment_id || dds.id,
      userId: dds.user_id,
      referenceNumber: dds.reference_number,
      tracesReferenceNumber: dds.traces_reference_number ?? null,
      geojson,
      farmersEvidence: safeFarmers,
      massBalanceSummary: { netMassKg, hsCode: dds.hs_code },
    });

    return NextResponse.json({
      passport: {
        reference_number: dds.reference_number,
        traces_reference_number: dds.traces_reference_number ?? null,
        status: dds.status,
        hs_code: dds.hs_code,
        net_mass_kg: netMassKg,
        invoice_number: dds.invoice_number,
        buyer_name: dds.buyer_name,
        buyer_country: dds.buyer_country,
        created_at: dds.created_at,
        xml_content: dds.xml_content,
        operator: {
          company_name: operator?.company_name ?? 'Verified Exporter',
          location: [operator?.company_city, operator?.company_state, 'India'].filter(Boolean).join(', '),
          eori: operator?.company_eori ?? null,
        },
        farmers: safeFarmers,
        geojson,
        audit_seal: auditSeal,
        eu_buyer_handoff: {
          downstreamPassThroughEligible: Boolean(dds.traces_reference_number),
          regulationBasis: 'Regulation (EU) 2025/2650 & Implementing Regulation (EU) 2025/1093',
          instructions: dds.traces_reference_number
            ? `Reference TRACES DDS #${dds.traces_reference_number} in your downstream EU submission without repeating farm-level due diligence.`
            : 'Download the RFC 7946 GeoJSON and DDS XML above to file directly in EU TRACES NT as the EU-established Operator.',
        },
      },
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
