import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import {
  buildEchoSOAPEnvelope,
  parseTracesSoapResponse,
  TRACES_SOAP_ACTIONS,
  validateTracesEnvironment,
} from '@/lib/tracesSoapClient';
import { resolveTracesAuthForUser } from '@/lib/tracesCredentials';

export const dynamic = 'force-dynamic';

/**
 * POST /api/traces/echo
 * Sends a live SOAP Echo request to EU TRACES NT EudrEchoService to validate
 * WS-Security UsernameToken + PasswordDigest, Timestamp, and WebServiceClientId.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const body = (await req.json().catch(() => ({}))) as {
      environment?: string;
    };
    const environment = validateTracesEnvironment(body.environment ?? 'acceptance');
    if (!environment) {
      return NextResponse.json(
        { ok: false, error: 'environment must be "acceptance" or "production"' },
        { status: 400 }
      );
    }

    const resolved = await resolveTracesAuthForUser(supabase, user.id, environment);
    if (!resolved) {
      return NextResponse.json(
        {
          ok: false,
          configured: false,
          error: `No TRACES NT ${environment} credentials configured for your account.`,
        },
        { status: 400 }
      );
    }

    const envelope = buildEchoSOAPEnvelope(resolved.auth, `NatureXpress-Echo-${Date.now()}`);
    const startedAt = Date.now();

    const res = await fetch(resolved.echoEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction: `"${TRACES_SOAP_ACTIONS.echo}"`,
      },
      body: envelope,
      signal: AbortSignal.timeout(20_000),
    });

    const latencyMs = Date.now() - startedAt;
    const responseText = await res.text();
    const parsed = parseTracesSoapResponse(responseText);
    const nowIso = new Date().toISOString();

    const ok = res.ok && parsed.success;
    const echoMessage = ok
      ? `Echo OK (${parsed.echoStatus || parsed.status || 'SUCCESS'}) in ${latencyMs}ms`
      : parsed.faultString || `HTTP ${res.status} from TRACES NT Echo`;

    if (resolved.source === 'tenant_db') {
      await supabase
        .from('operator_traces_credentials')
        .update({
          last_echo_status: ok ? 'ok' : 'failed',
          last_echo_message: echoMessage.slice(0, 500),
          last_echo_at: nowIso,
          updated_at: nowIso,
        })
        .eq('user_id', user.id)
        .eq('environment', environment);
    }

    if (!ok) {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          environment,
          source: resolved.source,
          wsClientId: resolved.auth.webServiceClientId || null,
          operatorRole: resolved.operatorRole,
          httpStatus: res.status,
          latencyMs,
          faultCode: parsed.faultCode,
          error: echoMessage,
          actionableHint: parsed.actionableHint,
          checkedAt: nowIso,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      environment,
      source: resolved.source,
      wsClientId: resolved.auth.webServiceClientId || null,
      operatorRole: resolved.operatorRole,
      echoStatus: parsed.echoStatus || parsed.status || 'OK',
      latencyMs,
      message: echoMessage,
      checkedAt: nowIso,
    });
  } catch (err) {
    console.error('[api/traces/echo] Error:', err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Echo test failed' },
      { status: 500 }
    );
  }
}
