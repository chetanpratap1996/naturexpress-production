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
    const isDemoToken = token === 'demo' || token === 'demo-eudr-passport-2026';

    if (!isDemoToken && (!token || !/^[A-Za-z0-9_-]{8,128}$/.test(token))) {
      return NextResponse.json({ error: 'Invalid passport token' }, { status: 400 });
    }

    // Permanent, zero-DB-dependency sample demo passport (evergreen /passport/demo).
    // Explicitly labelled as SAMPLE PREVIEW so illustrative data never masquerades as live satellite output.
    if (isDemoToken) {
      const demoFarmers = [
        {
          id: 'demo-plot-coffee-1',
          farmer_name: 'Kaveri Shade-Coffee Estate (Sample)',
          village: 'Aldur',
          district: 'Chikmagalur',
          state: 'Karnataka',
          gps_latitude: 13.316100,
          gps_longitude: 75.772000,
          land_area_hectares: 5.4,
          satellite_status: 'compliant',
          deforestation_detected: false,
          satellite_checked_at: null,
          harvest_period: '2026-11 to 2026-12',
          legality_status: 'sample_pending_review',
          geometry_geojson: {
            type: 'Polygon' as const,
            coordinates: [
              [
                [75.770754, 13.315196],
                [75.773246, 13.315196],
                [75.773246, 13.317004],
                [75.770754, 13.317004],
                [75.770754, 13.315196],
              ],
            ],
          },
          original_geometry_note: 'Submitted as 5-vertex closed WGS 84 polygon (geodesic area: 5.40 ha). No automatic vertex reordering applied.',
          crop_type: 'Shade Coffee',
          satellite_evidence: {
            isIllustrative: true,
            baselineDate: '2020-12-18',
            acquisitionDate: '2026-12-08',
            sceneId: 'ILLUSTRATIVE_S2B_T43PDR_20261208',
            cloudCoverPct: 4.2,
            ndvi2020: 0.74,
            ndviCurrent: 0.72,
            sarVhDeltaDb: -0.3,
            falsePositiveMitigated: true,
            mitigationReason: 'Illustrative same-season Sentinel-2 + Sentinel-1 SAR cross-check for shade-grown coffee canopy.',
            agroforestryLikely: true,
            reviewOutcome: 'no_change_detected_sample',
            protectedAreaOverlap: {
              flagged: false,
              zoneName: 'None detected (illustrative WDPA check)',
              source: 'postgis_wdpa' as const,
            },
          },
        },
        {
          id: 'demo-plot-coffee-2',
          farmer_name: 'Kodagu Arabica Smallholder Plot (Sample)',
          village: 'Madikeri',
          district: 'Kodagu',
          state: 'Karnataka',
          gps_latitude: 12.424412,
          gps_longitude: 75.738245,
          land_area_hectares: 2.35,
          satellite_status: 'compliant',
          deforestation_detected: false,
          satellite_checked_at: null,
          harvest_period: '2026-11 to 2026-12',
          legality_status: 'sample_pending_review',
          geometry_geojson: null,
          original_geometry_note: 'Plot ≤ 4 ha: WGS 84 6-decimal Point coordinate permitted under EUDR Art. 2(28). Area explicitly supplied.',
          crop_type: 'Shade Coffee',
          satellite_evidence: {
            isIllustrative: true,
            baselineDate: '2020-12-14',
            acquisitionDate: '2026-12-05',
            sceneId: 'ILLUSTRATIVE_S2A_T43PDQ_20261205',
            cloudCoverPct: 6.1,
            ndvi2020: 0.71,
            ndviCurrent: 0.70,
            sarVhDeltaDb: -0.1,
            falsePositiveMitigated: false,
            agroforestryLikely: true,
            reviewOutcome: 'no_change_detected_sample',
            protectedAreaOverlap: {
              flagged: false,
              zoneName: 'None detected (illustrative WDPA check)',
              source: 'postgis_wdpa' as const,
            },
          },
        },
        {
          id: 'demo-plot-coffee-3',
          farmer_name: 'Sakleshpur Valley Coffee Lot (Sample)',
          village: 'Sakleshpur',
          district: 'Hassan',
          state: 'Karnataka',
          gps_latitude: 12.944218,
          gps_longitude: 75.786634,
          land_area_hectares: 3.15,
          satellite_status: 'compliant',
          deforestation_detected: false,
          satellite_checked_at: null,
          harvest_period: '2026-11 to 2026-12',
          legality_status: 'sample_pending_review',
          geometry_geojson: null,
          original_geometry_note: 'Plot ≤ 4 ha: WGS 84 6-decimal Point coordinate permitted under EUDR Art. 2(28). Area explicitly supplied.',
          crop_type: 'Shade Coffee',
          satellite_evidence: {
            isIllustrative: true,
            baselineDate: '2020-12-18',
            acquisitionDate: '2026-12-08',
            sceneId: 'ILLUSTRATIVE_S2B_T43PDR_20261208',
            cloudCoverPct: 3.8,
            ndvi2020: 0.76,
            ndviCurrent: 0.74,
            sarVhDeltaDb: -0.2,
            falsePositiveMitigated: false,
            agroforestryLikely: true,
            reviewOutcome: 'no_change_detected_sample',
            protectedAreaOverlap: {
              flagged: false,
              zoneName: 'None detected (illustrative WDPA check)',
              source: 'postgis_wdpa' as const,
            },
          },
        },
      ];
      const demoGeojson = buildEudrGeoJSON(demoFarmers, 'IN');
      const demoXml = `<?xml version="1.0" encoding="UTF-8"?>\n<!--\n  NatureXpress Buyer Handoff Summary XML (Illustrative Sample Only).\n  NOT for direct TRACES NT portal upload:\n  - TRACES NT portal UI upload accepts RFC 7946 GeoJSON (.geojson).\n  - Automated EU submission uses TRACES NT V4 SOAP API:\n    http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4\n-->\n<HandoffSummary xmlns="urn:naturexpress:eudr:handoff-summary:v1">\n  <Header>\n    <DocumentId>NX-DEMO-COFFEE-01</DocumentId>\n    <Regulation>EU 2023/1115 (amended by Reg. 2025/2650)</Regulation>\n    <LifecycleStatus>SAMPLE_PREVIEW</LifecycleStatus>\n    <Version>1.0</Version>\n  </Header>\n  <Product>\n    <Description>Shade-Grown Arabica Green Coffee (Sample Demo)</Description>\n    <HSCode>0901.11</HSCode>\n    <NetMass unit="KGM">12400</NetMass>\n    <CountryOfProduction>IN</CountryOfProduction>\n    <HarvestPeriod>2026-11 to 2026-12</HarvestPeriod>\n  </Product>\n  <Traceability>\n    <PlotCount>3</PlotCount>\n    <TotalAreaHectares>10.90</TotalAreaHectares>\n    <TraceabilityCoveragePct>100</TraceabilityCoveragePct>\n    <UnverifiedMixedKg>0</UnverifiedMixedKg>\n  </Traceability>\n</HandoffSummary>`;
      const demoAuditSeal = buildCryptographicAuditBundle({
        shipmentId: 'NX-DEMO-COFFEE-01',
        userId: 'demo',
        referenceNumber: 'NX-DEMO-COFFEE-01',
        tracesReferenceNumber: null,
        geojson: demoGeojson,
        farmersEvidence: demoFarmers,
        massBalanceSummary: { netMassKg: 12400, hsCode: '0901.11' },
      });

      return NextResponse.json({
        passport: {
          is_demo_preview: true,
          reference_number: 'NX-DEMO-COFFEE-01',
          traces_reference_number: null,
          status: 'sample_preview',
          lifecycle_status: 'sample_preview',
          version: '1.0',
          hs_code: '0901.11',
          commodity: 'Coffee',
          harvest_period: '2026-11 to 2026-12',
          country_risk_checked_at: '2026-12-15',
          net_mass_kg: 12400,
          invoice_number: 'SAMPLE-INV-001',
          buyer_name: 'Hamburg Specialty Coffee GmbH (Sample)',
          buyer_country: 'DE',
          created_at: '2026-12-15T09:30:00.000Z',
          xml_content: demoXml,
          xml_kind: 'handoff_summary',
          operator: {
            company_name: 'DEMO — Kaveri Agro Exports',
            location: 'Chikmagalur, Karnataka, India',
            eori: null,
          },
          farmers: demoFarmers,
          geojson: demoGeojson,
          audit_seal: {
            ...demoAuditSeal,
            sealedAt: '2026-12-15T09:30:00.000Z',
            retentionUntil: '2031-12-15T09:30:00.000Z',
          },
          traceability_chain: {
            coveragePct: 100,
            linkedPlotsCount: 3,
            unverifiedMixedKg: 0,
            stages: [
              { stage: 'Production Plots', qtyLabel: '10.90 ha across 3 coffee plots', ref: '3 WGS 84 records' },
              { stage: 'Harvest', qtyLabel: '62,000 kg ripe cherry (illustrative)', ref: 'Nov–Dec 2026 harvest window' },
              { stage: 'Procurement', qtyLabel: '15,500 kg parchment received', ref: 'Segregated coffee-only lots' },
              { stage: 'Processing & Curing', qtyLabel: '12,400 kg clean green bean (0.80× yield)', ref: 'Batch cure · 0 kg mixed' },
              { stage: 'Export Consignment', qtyLabel: '12,400 kg net mass → DE', ref: 'SAMPLE-INV-001 · HS 0901.11' },
            ],
          },
          legality_evidence: [
            {
              category: 'Land Use & Tenure Rights',
              documentType: 'RTC / Pahani Extract (Sample Placeholder)',
              authority: 'Govt. of Karnataka Revenue Dept.',
              status: 'missing',
              note: 'Illustrative demo omits private land records. Real shipments attach verified RTC/Pahani PDFs.',
            },
            {
              category: 'Environmental Compliance',
              documentType: 'Shade-Coffee Agroforestry Declaration',
              authority: 'Estate / Coffee Board Registration',
              status: 'pending_review',
              note: 'Recommended supporting record for shade-coffee agroforestry under EUDR Art. 9(1)(h).',
            },
            {
              category: 'Labour & Human Rights',
              documentType: 'Supplier Self-Declaration (Statutory Compliance)',
              authority: 'Exporter / FPO Signatory',
              status: 'pending_review',
              note: 'Separate legality stream required regardless of India Low-Risk status.',
            },
            {
              category: 'Tax, Anti-Corruption & Trade',
              documentType: 'Coffee Board RCMC & Export Invoice',
              authority: 'Coffee Board of India / DGFT',
              status: 'pending_review',
              note: 'Attach shipping bill / RCMC for 5-year Art. 12 retention.',
            },
          ],
          eu_buyer_handoff: {
            downstreamPassThroughEligible: false,
            regulationBasis: 'Regulation (EU) 2025/2650 & Implementing Regulation (EU) 2025/1093',
            instructions:
              'SAMPLE PREVIEW: Download the RFC 7946 GeoJSON (for direct TRACES NT portal upload), Handoff Summary XML, GS1 JSON-LD, and Audit Dossier PDF to preview the EU Buyer Handoff package.',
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
