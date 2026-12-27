import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import {
  buildWithdrawDdsV4SOAPEnvelope,
  parseTracesSoapResponse,
  TRACES_SOAP_ACTIONS,
  validateTracesEnvironment,
} from '@/lib/tracesSoapClient';
import { resolveTracesAuthForUser } from '@/lib/tracesCredentials';

export const dynamic = 'force-dynamic';

/**
 * POST /api/traces/withdraw
 * Withdraws/cancels a submitted DDS via official TRACES NT V4 withdrawDds
 * (valid while SUBMITTED or within the 72-hour amendment window).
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
      .select('id, user_id, traces_uuid, traces_reference_number')
      .eq('id', ddsId)
      .eq('user_id', user.id)
      .single();

    if (ddsErr || !dds) {
      return NextResponse.json({ error: 'DDS record not found' }, { status: 404 });
    }
    if (!dds.traces_uuid) {
      return NextResponse.json(
        { error: 'This DDS does not have a TRACES NT UUID yet (must be submitted via V4 first).' },
        { status: 400 }
      );
    }

    const resolved = await resolveTracesAuthForUser(supabase, user.id, environment);
    if (!resolved) {
      return NextResponse.json(
        { error: `No TRACES NT ${environment} credentials configured for this account.` },
        { status: 400 }
      );
    }

    const envelope = buildWithdrawDdsV4SOAPEnvelope(dds.traces_uuid, resolved.auth);
    const res = await fetch(resolved.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction: `"${TRACES_SOAP_ACTIONS.withdrawDds}"`,
      },
      body: envelope,
      signal: AbortSignal.timeout(20_000),
    });

    const responseText = await res.text();
    const parsed = parseTracesSoapResponse(responseText);

    if (!res.ok || !parsed.success) {
      return NextResponse.json(
        {
          withdrawn: false,
          environment,
          faultCode: parsed.faultCode,
          error: parsed.faultString || `TRACES NT withdrawDds returned HTTP ${res.status}`,
          actionableHint: parsed.actionableHint,
        },
        { status: 502 }
      );
    }

    const nextStatus = parsed.status || 'WITHDRAWN';
    await supabase
      .from('dds_submissions')
      .update({
        traces_status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', ddsId);

    return NextResponse.json({
      withdrawn: true,
      environment,
      ddsUuid: parsed.ddsUuid || dds.traces_uuid,
      tracesStatus: nextStatus,
    });
  } catch (err) {
    console.error('[api/traces/withdraw] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'TRACES withdraw failed' },
      { status: 500 }
    );
  }
}
