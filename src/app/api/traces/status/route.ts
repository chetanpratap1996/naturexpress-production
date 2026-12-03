import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import {
  buildRetrieveDdsSOAPEnvelope,
  parseTracesSoapResponse,
} from '@/lib/tracesSoapClient';

export const dynamic = 'force-dynamic';

/**
 * Query EU TRACES NT EUDRRetrievalServiceV1 to fetch official Reference & Verification numbers.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const { ddsId, environment = 'acceptance' } = (await req.json()) as {
      ddsId?: string;
      environment?: 'acceptance' | 'production';
    };

    if (!ddsId) {
      return NextResponse.json({ error: 'ddsId is required' }, { status: 400 });
    }

    const { data: dds, error: ddsErr } = await supabase
      .from('dds_submissions')
      .select('id, user_id, reference_number, traces_reference_number, status')
      .eq('id', ddsId)
      .eq('user_id', user.id)
      .single();

    if (ddsErr || !dds) {
      return NextResponse.json({ error: 'DDS record not found' }, { status: 404 });
    }

    const tracesUser = process.env.TRACES_USERNAME;
    const tracesKey = process.env.TRACES_WEB_SERVICE_KEY;
    if (!tracesUser || !tracesKey) {
      return NextResponse.json({
        configured: false,
        status: dds.status,
        referenceNumber: dds.reference_number,
        tracesReferenceNumber: dds.traces_reference_number || null,
        message: 'TRACES NT credentials not configured; returning local DDS status.',
      });
    }

    const endpoint =
      environment === 'production'
        ? process.env.TRACES_RETRIEVAL_PRODUCTION_URL || 'https://webgate.ec.europa.eu/tracesnt/ws/EUDRRetrievalServiceV1'
        : process.env.TRACES_RETRIEVAL_ACCEPTANCE_URL || 'https://webgate.acceptance.ec.europa.eu/tracesnt/ws/EUDRRetrievalServiceV1';

    const lookupRef = dds.traces_reference_number || dds.reference_number;
    const envelope = buildRetrieveDdsSOAPEnvelope(lookupRef, tracesUser, tracesKey);

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction: '"http://ec.europa.eu/sanco/tracesnt/eudr/retrieval/v1/getStatementByIdentifiers"',
      },
      body: envelope,
      signal: AbortSignal.timeout(20_000),
    });

    const responseText = await res.text();
    const parsed = parseTracesSoapResponse(responseText);

    if (!res.ok || !parsed.success) {
      return NextResponse.json(
        {
          configured: true,
          retrieved: false,
          faultCode: parsed.faultCode,
          error: parsed.faultString || `TRACES NT Retrieval returned HTTP ${res.status}`,
          actionableHint: parsed.actionableHint,
        },
        { status: 502 }
      );
    }

    if (parsed.tracesReferenceNumber) {
      await supabase
        .from('dds_submissions')
        .update({
          traces_reference_number: parsed.tracesReferenceNumber,
          updated_at: new Date().toISOString(),
        })
        .eq('id', ddsId);
    }

    return NextResponse.json({
      configured: true,
      retrieved: true,
      environment,
      tracesReferenceNumber: parsed.tracesReferenceNumber || null,
      verificationNumber: parsed.verificationNumber || null,
      tracesStatus: parsed.status,
    });
  } catch (err) {
    console.error('[api/traces/status] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'TRACES status check failed' },
      { status: 500 }
    );
  }
}
