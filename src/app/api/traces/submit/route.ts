import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase configuration missing');
  return createClient(url, key);
}

/**
 * Direct EU TRACES NT EUDR Operator API bridge (Acceptance / Production).
 * Requires EU-established Operator credentials (TRACES_USERNAME + TRACES_WEB_SERVICE_KEY).
 * Non-EU Indian exporters without an EU entity use the Buyer Handoff Passport instead.
 */
export async function POST(req: NextRequest) {
  try {
    const { ddsId, environment = 'acceptance' } = (await req.json()) as {
      ddsId?: string;
      environment?: 'acceptance' | 'production';
    };

    if (!ddsId) {
      return NextResponse.json({ error: 'ddsId is required' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: dds, error: ddsErr } = await supabase
      .from('dds_submissions')
      .select('id,reference_number,xml_content,passport_token,status')
      .eq('id', ddsId)
      .single();

    if (ddsErr || !dds) {
      return NextResponse.json({ error: 'DDS record not found' }, { status: 404 });
    }

    if (!dds.xml_content) {
      return NextResponse.json({ error: 'DDS XML payload is empty' }, { status: 400 });
    }

    const tracesUser = process.env.TRACES_USERNAME;
    const tracesKey = process.env.TRACES_WEB_SERVICE_KEY;
    const endpoint =
      environment === 'production'
        ? process.env.TRACES_PRODUCTION_URL || 'https://webgate.ec.europa.eu/tracesnt/ws/EUDRSubmissionServiceV1'
        : process.env.TRACES_ACCEPTANCE_URL || 'https://webgate.acceptance.ec.europa.eu/tracesnt/ws/EUDRSubmissionServiceV1';

    if (!tracesUser || !tracesKey) {
      return NextResponse.json({
        submitted: false,
        mode: 'buyer_handoff_required',
        message:
          'EU TRACES NT Web Service credentials (TRACES_USERNAME / TRACES_WEB_SERVICE_KEY) are not configured on this server. Share the Buyer Compliance Passport or XML/GeoJSON with your EU-established importer to file in TRACES NT.',
        passportUrl: dds.passport_token ? `/passport/${dds.passport_token}` : null,
      });
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'X-TRACES-Username': tracesUser,
        'X-TRACES-WebServiceKey': tracesKey,
      },
      body: dds.xml_content,
      signal: AbortSignal.timeout(25_000),
    });

    const responseText = await res.text();
    if (!res.ok) {
      return NextResponse.json(
        {
          submitted: false,
          mode: 'traces_rejected',
          status: res.status,
          error: `TRACES NT (${environment}) returned HTTP ${res.status}`,
          details: responseText.slice(0, 600),
        },
        { status: 502 }
      );
    }

    await supabase
      .from('dds_submissions')
      .update({ status: 'Submitted', updated_at: new Date().toISOString() })
      .eq('id', ddsId);

    return NextResponse.json({
      submitted: true,
      environment,
      referenceNumber: dds.reference_number,
      tracesResponsePreview: responseText.slice(0, 400),
    });
  } catch (err) {
    console.error('[api/traces/submit] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'TRACES submission failed' },
      { status: 500 }
    );
  }
}
