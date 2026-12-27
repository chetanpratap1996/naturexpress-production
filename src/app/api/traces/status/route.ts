import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import {
  buildGetDdsByUuidSOAPEnvelope,
  buildRetrieveDdsSOAPEnvelope,
  parseTracesSoapResponse,
  TRACES_SOAP_ACTIONS,
  validateTracesEnvironment,
} from '@/lib/tracesSoapClient';
import { resolveTracesAuthForUser } from '@/lib/tracesCredentials';

export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Query EU TRACES NT EUDRDueDiligenceStatementServiceV4 to fetch official Reference & Verification numbers.
 * Uses `getDds` when a TRACES UUID is stored, or `getDdsByInternalReference` otherwise.
 * (Note: `getDdsByIdentifiers` is discontinued in TRACES NT V4.)
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const body = (await req.json()) as {
      ddsId?: string;
      environment?: string;
    };
    const ddsId = body.ddsId;
    const environment = validateTracesEnvironment(body.environment ?? 'acceptance');

    if (!ddsId) {
      return NextResponse.json({ error: 'ddsId is required' }, { status: 400 });
    }
    if (!environment) {
      return NextResponse.json(
        { error: 'environment must be "acceptance" or "production"' },
        { status: 400 }
      );
    }

    const { data: dds, error: ddsErr } = await supabase
      .from('dds_submissions')
      .select('id, user_id, reference_number, traces_reference_number, traces_uuid, status')
      .eq('id', ddsId)
      .eq('user_id', user.id)
      .single();

    if (ddsErr || !dds) {
      return NextResponse.json({ error: 'DDS record not found' }, { status: 404 });
    }

    const resolved = await resolveTracesAuthForUser(supabase, user.id, environment);
    if (!resolved) {
      return NextResponse.json({
        configured: false,
        status: dds.status,
        referenceNumber: dds.reference_number,
        tracesReferenceNumber: dds.traces_reference_number || null,
        message: 'TRACES NT credentials not configured; returning local DDS status.',
      });
    }

    const candidateUuid =
      dds.traces_uuid ||
      (dds.traces_reference_number && UUID_RE.test(dds.traces_reference_number)
        ? dds.traces_reference_number
        : null);

    const useUuidLookup = Boolean(candidateUuid);
    const envelope = useUuidLookup
      ? buildGetDdsByUuidSOAPEnvelope([candidateUuid!], resolved.auth)
      : buildRetrieveDdsSOAPEnvelope(dds.reference_number, resolved.auth);
    const soapAction = useUuidLookup
      ? TRACES_SOAP_ACTIONS.getDds
      : TRACES_SOAP_ACTIONS.getDdsByInternalReference;

    const res = await fetch(resolved.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction: `"${soapAction}"`,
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
          operation: useUuidLookup ? 'getDds' : 'getDdsByInternalReference',
          faultCode: parsed.faultCode,
          error: parsed.faultString || `TRACES NT Retrieval returned HTTP ${res.status}`,
          actionableHint: parsed.actionableHint,
        },
        { status: 502 }
      );
    }

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (parsed.ddsUuid) updatePayload.traces_uuid = parsed.ddsUuid;
    if (parsed.tracesReferenceNumber) updatePayload.traces_reference_number = parsed.tracesReferenceNumber;
    if (parsed.verificationNumber) updatePayload.traces_verification_number = parsed.verificationNumber;
    if (parsed.status) updatePayload.traces_status = parsed.status;

    const { error: updErr } = await supabase
      .from('dds_submissions')
      .update(updatePayload)
      .eq('id', ddsId);

    if (updErr && updErr.message?.includes('traces_') && parsed.tracesReferenceNumber) {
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
      operation: useUuidLookup ? 'getDds' : 'getDdsByInternalReference',
      ddsUuid: parsed.ddsUuid || candidateUuid || null,
      tracesReferenceNumber: parsed.tracesReferenceNumber || null,
      referenceNumberInfo: parsed.referenceNumberInfo || null,
      verificationNumber: parsed.verificationNumber || null,
      tracesStatus: parsed.status,
      rejectionReason: parsed.rejectionReason || null,
      communicationToOperator: parsed.communicationToOperator || null,
      overviews: parsed.overviews || [],
    });
  } catch (err) {
    console.error('[api/traces/status] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'TRACES status check failed' },
      { status: 500 }
    );
  }
}
