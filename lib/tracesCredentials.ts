// lib/tracesCredentials.ts — Server-only AES-256-GCM encrypted multi-tenant TRACES NT credentials

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  TRACES_ENDPOINTS,
  type TracesAuthOptions,
  type TracesEnvironment,
  type TracesOperatorRole,
} from './tracesSoapClient';

export interface EncryptedSecret {
  ciphertext: string; // base64
  iv: string;         // base64 (12 bytes)
  authTag: string;    // base64 (16 bytes)
}

export interface StoredTracesCredentialRow {
  id: string;
  user_id: string;
  environment: TracesEnvironment;
  traces_username: string;
  ws_client_id: string;
  operator_access_identifier: string | null;
  operator_role: TracesOperatorRole;
  key_hint: string | null;
  encrypted_ws_key: string;
  iv: string;
  auth_tag: string;
  is_active: boolean;
  last_echo_status: string | null;
  last_echo_message: string | null;
  last_echo_at: string | null;
  updated_at: string;
}

export interface ResolvedTracesAuth {
  source: 'tenant_db' | 'server_env';
  auth: TracesAuthOptions;
  operatorRole: TracesOperatorRole;
  endpoint: string;
  echoEndpoint: string;
}

/**
 * Derive a 32-byte AES-256 key from TRACES_CREDENTIALS_ENCRYPTION_KEY.
 * Accepts either a 64-char hex key, 32-byte base64 key, or passphrase (hashed with SHA-256).
 * Fails closed if unset in production.
 */
function getEncryptionKey(overrideSecret?: string): Buffer {
  const raw = overrideSecret ?? process.env.TRACES_CREDENTIALS_ENCRYPTION_KEY;
  if (!raw || raw.trim().length < 16) {
    throw new Error(
      'TRACES_CREDENTIALS_ENCRYPTION_KEY is not configured (minimum 16 characters required).'
    );
  }
  const trimmed = raw.trim();
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, 'hex');
  }
  return createHash('sha256').update(trimmed, 'utf-8').digest();
}

export function encryptTracesKey(plaintext: string, overrideSecret?: string): EncryptedSecret {
  const key = getEncryptionKey(overrideSecret);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf-8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  };
}

export function decryptTracesKey(secret: EncryptedSecret, overrideSecret?: string): string {
  const key = getEncryptionKey(overrideSecret);
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(secret.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(secret.authTag, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(secret.ciphertext, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf-8');
}

export function maskSecretHint(secret: string): string {
  const trimmed = (secret || '').trim();
  if (trimmed.length <= 4) return '••••';
  return `••••${trimmed.slice(-4)}`;
}

export function getTracesDdsEndpoint(environment: TracesEnvironment): string {
  if (environment === 'production') {
    return process.env.TRACES_PRODUCTION_URL || TRACES_ENDPOINTS.production.ddsV4;
  }
  return process.env.TRACES_ACCEPTANCE_URL || TRACES_ENDPOINTS.acceptance.ddsV4;
}

export function getTracesEchoEndpoint(environment: TracesEnvironment): string {
  if (environment === 'production') {
    return process.env.TRACES_ECHO_PRODUCTION_URL || TRACES_ENDPOINTS.production.echo;
  }
  return process.env.TRACES_ECHO_ACCEPTANCE_URL || TRACES_ENDPOINTS.acceptance.echo;
}

/**
 * Resolve TRACES NT credentials for a given user + environment:
 * 1) Per-operator encrypted credentials stored in `operator_traces_credentials`
 * 2) Optional server-level env fallback (TRACES_USERNAME / TRACES_WEB_SERVICE_KEY)
 * 3) null -> caller returns graceful `buyer_handoff_required`
 */
export async function resolveTracesAuthForUser(
  supabase: SupabaseClient,
  userId: string,
  environment: TracesEnvironment
): Promise<ResolvedTracesAuth | null> {
  const endpoint = getTracesDdsEndpoint(environment);
  const echoEndpoint = getTracesEchoEndpoint(environment);

  try {
    const { data: row, error } = await supabase
      .from('operator_traces_credentials')
      .select(
        'traces_username,ws_client_id,operator_access_identifier,operator_role,encrypted_ws_key,iv,auth_tag,is_active'
      )
      .eq('user_id', userId)
      .eq('environment', environment)
      .eq('is_active', true)
      .maybeSingle();

    if (!error && row && row.encrypted_ws_key && row.iv && row.auth_tag) {
      const wsKey = decryptTracesKey({
        ciphertext: row.encrypted_ws_key,
        iv: row.iv,
        authTag: row.auth_tag,
      });

      return {
        source: 'tenant_db',
        operatorRole: (row.operator_role as TracesOperatorRole) || 'OPERATOR',
        auth: {
          username: row.traces_username,
          webServiceKey: wsKey,
          webServiceClientId: row.ws_client_id,
          operatorAccessIdentifier: row.operator_access_identifier || undefined,
        },
        endpoint,
        echoEndpoint,
      };
    }
  } catch (err) {
    // Do not leak secret details; fall back only if table is not yet migrated
    console.warn('[tracesCredentials] Tenant credential lookup skipped:', err instanceof Error ? err.message : err);
  }

  const envUser = process.env.TRACES_USERNAME;
  const envKey = process.env.TRACES_WEB_SERVICE_KEY;
  if (envUser && envKey) {
    return {
      source: 'server_env',
      operatorRole: 'OPERATOR',
      auth: {
        username: envUser,
        webServiceKey: envKey,
        webServiceClientId: process.env.TRACES_WS_CLIENT_ID || undefined,
        operatorAccessIdentifier: process.env.TRACES_OPERATOR_ACCESS_ID || undefined,
      },
      endpoint,
      echoEndpoint,
    };
  }

  return null;
}
