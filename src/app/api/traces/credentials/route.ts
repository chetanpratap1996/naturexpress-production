import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { encryptTracesKey, maskSecretHint } from '@/lib/tracesCredentials';
import type { TracesEnvironment, TracesOperatorRole } from '@/lib/tracesSoapClient';

export const dynamic = 'force-dynamic';

const VALID_ENVS = new Set<TracesEnvironment>(['acceptance', 'production']);
const VALID_ROLES = new Set<TracesOperatorRole>(['OPERATOR', 'REPRESENTATIVE_OPERATOR']);

/**
 * GET /api/traces/credentials
 * Returns masked metadata for the authenticated user's Acceptance & Production TRACES NT profiles.
 * Never returns encrypted ciphertext, IV, auth tag, or plaintext Web Service Keys.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const { data, error } = await supabase
      .from('operator_traces_credentials')
      .select(
        'environment,traces_username,ws_client_id,operator_access_identifier,operator_role,key_hint,is_active,last_echo_status,last_echo_message,last_echo_at,updated_at'
      )
      .eq('user_id', user.id);

    if (error) {
      // Gracefully report unmigrated schema instead of crashing Settings UI
      if (error.message?.includes('does not exist') || error.code === '42P01') {
        return NextResponse.json({
          migrated: false,
          encryptionConfigured: Boolean(process.env.TRACES_CREDENTIALS_ENCRYPTION_KEY),
          credentials: [],
          message: 'Run supabase-migrations/add_operator_traces_credentials.sql in Supabase SQL Editor.',
        });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      migrated: true,
      encryptionConfigured: Boolean(process.env.TRACES_CREDENTIALS_ENCRYPTION_KEY),
      credentials: data ?? [],
    });
  } catch (err) {
    console.error('[api/traces/credentials] GET error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load TRACES credentials' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/traces/credentials
 * Encrypts (AES-256-GCM) and upserts per-operator TRACES NT V4 credentials.
 * If webServiceKey is omitted on update, keeps the existing encrypted key intact.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const body = (await req.json()) as {
      environment?: string;
      tracesUsername?: string;
      wsClientId?: string;
      webServiceKey?: string;
      operatorAccessIdentifier?: string;
      operatorRole?: string;
      isActive?: boolean;
    };

    const environment = (body.environment || 'acceptance') as TracesEnvironment;
    if (!VALID_ENVS.has(environment)) {
      return NextResponse.json({ error: 'environment must be acceptance or production' }, { status: 400 });
    }

    const tracesUsername = (body.tracesUsername || '').trim();
    const wsClientId = (body.wsClientId || '').trim();
    const webServiceKey = (body.webServiceKey || '').trim();
    const operatorAccessIdentifier = (body.operatorAccessIdentifier || '').trim().slice(0, 16) || null;
    const operatorRole = (body.operatorRole || 'OPERATOR') as TracesOperatorRole;

    if (!tracesUsername) {
      return NextResponse.json({ error: 'TRACES Username is required.' }, { status: 400 });
    }
    if (!wsClientId) {
      return NextResponse.json(
        { error: 'WebServiceClientId is required (e.g. "eudr-test" for Acceptance).' },
        { status: 400 }
      );
    }
    if (!VALID_ROLES.has(operatorRole)) {
      return NextResponse.json(
        { error: 'operatorRole must be OPERATOR or REPRESENTATIVE_OPERATOR.' },
        { status: 400 }
      );
    }

    // Check if record already exists when webServiceKey is omitted
    const { data: existing } = await supabase
      .from('operator_traces_credentials')
      .select('id,encrypted_ws_key,iv,auth_tag,key_hint')
      .eq('user_id', user.id)
      .eq('environment', environment)
      .maybeSingle();

    if (!webServiceKey && !existing) {
      return NextResponse.json(
        { error: 'Web Service Authentication Key is required when creating credentials.' },
        { status: 400 }
      );
    }

    let encryptedFields: {
      encrypted_ws_key: string;
      iv: string;
      auth_tag: string;
      key_hint: string | null;
    };

    if (webServiceKey) {
      const enc = encryptTracesKey(webServiceKey);
      encryptedFields = {
        encrypted_ws_key: enc.ciphertext,
        iv: enc.iv,
        auth_tag: enc.authTag,
        key_hint: maskSecretHint(webServiceKey),
      };
    } else {
      encryptedFields = {
        encrypted_ws_key: existing!.encrypted_ws_key,
        iv: existing!.iv,
        auth_tag: existing!.auth_tag,
        key_hint: existing!.key_hint,
      };
    }

    const nowIso = new Date().toISOString();
    const { data: saved, error } = await supabase
      .from('operator_traces_credentials')
      .upsert(
        {
          user_id: user.id,
          environment,
          traces_username: tracesUsername,
          ws_client_id: wsClientId,
          operator_access_identifier: operatorAccessIdentifier,
          operator_role: operatorRole,
          is_active: body.isActive !== false,
          ...encryptedFields,
          updated_at: nowIso,
        },
        { onConflict: 'user_id,environment' }
      )
      .select(
        'environment,traces_username,ws_client_id,operator_access_identifier,operator_role,key_hint,is_active,last_echo_status,last_echo_message,last_echo_at,updated_at'
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ saved: true, credential: saved });
  } catch (err) {
    console.error('[api/traces/credentials] POST error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save TRACES credentials' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/traces/credentials?environment=acceptance|production
 */
export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const envParam = req.nextUrl.searchParams.get('environment') as TracesEnvironment | null;
    if (!envParam || !VALID_ENVS.has(envParam)) {
      return NextResponse.json({ error: 'Valid environment query param is required.' }, { status: 400 });
    }

    const { error } = await supabase
      .from('operator_traces_credentials')
      .delete()
      .eq('user_id', user.id)
      .eq('environment', envParam);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true, environment: envParam });
  } catch (err) {
    console.error('[api/traces/credentials] DELETE error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete TRACES credentials' },
      { status: 500 }
    );
  }
}
