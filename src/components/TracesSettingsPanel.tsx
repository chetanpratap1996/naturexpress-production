'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import {
  PlugsConnected,
  ShieldCheck,
  CheckCircle,
  WarningCircle,
  Trash,
  FloppyDisk,
  ArrowClockwise,
} from '@phosphor-icons/react';

type EnvType = 'acceptance' | 'production';
type RoleType = 'OPERATOR' | 'REPRESENTATIVE_OPERATOR';

interface CredentialMeta {
  environment: EnvType;
  traces_username: string;
  ws_client_id: string;
  operator_access_identifier: string | null;
  operator_role: RoleType;
  key_hint: string | null;
  is_active: boolean;
  last_echo_status: 'ok' | 'failed' | null;
  last_echo_message: string | null;
  last_echo_at: string | null;
  updated_at: string;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: '1.5px solid #e2e8f0',
  fontSize: 13,
  color: '#0f172a',
  background: '#fff',
  outline: 'none',
  fontFamily: 'inherit',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  color: '#475569',
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  marginBottom: 6,
};

export default function TracesSettingsPanel() {
  const [env, setEnv] = useState<EnvType>('acceptance');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [migrated, setMigrated] = useState(true);
  const [encryptionConfigured, setEncryptionConfigured] = useState(true);
  const [items, setItems] = useState<CredentialMeta[]>([]);
  const [prodConfirm, setProdConfirm] = useState(false);

  const [username, setUsername] = useState('');
  const [wsClientId, setWsClientId] = useState('eudr-test');
  const [webServiceKey, setWebServiceKey] = useState('');
  const [operatorAccessId, setOperatorAccessId] = useState('');
  const [operatorRole, setOperatorRole] = useState<RoleType>('OPERATOR');

  const getToken = async () => {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || null;
  };

  const loadCredentials = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch('/api/traces/credentials', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Could not load TRACES credentials');
        return;
      }
      setMigrated(json.migrated !== false);
      setEncryptionConfigured(json.encryptionConfigured !== false);
      setItems(json.credentials || []);
    } catch {
      toast.error('Failed to reach TRACES credentials API');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCredentials();
  }, [loadCredentials]);

  // Populate form when switching environment or when items reload
  useEffect(() => {
    const match = items.find((c) => c.environment === env);
    if (match) {
      setUsername(match.traces_username);
      setWsClientId(match.ws_client_id);
      setOperatorAccessId(match.operator_access_identifier || '');
      setOperatorRole(match.operator_role || 'OPERATOR');
      setWebServiceKey(''); // write-only: never populated from server
    } else {
      setUsername('');
      setWsClientId(env === 'acceptance' ? 'eudr-test' : '');
      setOperatorAccessId('');
      setOperatorRole('OPERATOR');
      setWebServiceKey('');
    }
    setProdConfirm(false);
  }, [env, items]);

  const current = items.find((c) => c.environment === env);

  const handleSave = async () => {
    if (!username.trim()) {
      toast.error('TRACES Username (EU Login) is required.');
      return;
    }
    if (!wsClientId.trim()) {
      toast.error('WebServiceClientId is required (e.g. "eudr-test" on Acceptance).');
      return;
    }
    if (!current && !webServiceKey.trim()) {
      toast.error('Web Service Authentication Key is required when creating credentials.');
      return;
    }
    if (env === 'production' && !prodConfirm) {
      toast.error('Please confirm before saving Production EU TRACES NT credentials.');
      return;
    }
    setSaving(true);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch('/api/traces/credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          environment: env,
          tracesUsername: username,
          wsClientId,
          webServiceKey: webServiceKey || undefined,
          operatorAccessIdentifier: operatorAccessId || undefined,
          operatorRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Could not save credentials');
        return;
      }
      toast.success(`Saved encrypted ${env} TRACES NT credentials`);
      setWebServiceKey('');
      await loadCredentials();
    } catch {
      toast.error('Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleTestEcho = async () => {
    setTesting(true);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch('/api/traces/echo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ environment: env }),
      });
      const json = await res.json();
      if (json.ok) {
        toast.success(json.message || 'TRACES NT Echo succeeded');
      } else {
        toast.error(json.error || 'TRACES NT Echo failed', {
          description: json.actionableHint,
        });
      }
      await loadCredentials();
    } catch {
      toast.error('Echo test request failed');
    } finally {
      setTesting(false);
    }
  };

  const handleDelete = async () => {
    if (env === 'production' && !window.confirm('Remove Production EU TRACES NT credentials from this account?')) {
      return;
    }
    setDeleting(true);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch(`/api/traces/credentials?environment=${env}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Delete failed');
        return;
      }
      toast.success(`Removed ${env} TRACES NT credentials`);
      await loadCredentials();
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 18, overflow: 'hidden' }}>
      <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: '0 0 3px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <PlugsConnected size={17} weight="duotone" color="#0f4c3a" />
            EU TRACES NT V4 Direct API
          </h2>
          <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>
            Per-operator encrypted credentials (AES-256-GCM) for direct DDS submission &amp; status polling
          </p>
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#0f4c3a', background: '#eaf2ee', border: '1px solid #cce0d6', padding: '4px 10px', borderRadius: 999 }}>
          Contract: V4 WSDL/XSD
        </span>
      </div>

      <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Guidance banner */}
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px', fontSize: 12, color: '#334155', lineHeight: 1.55 }}>
          <strong style={{ color: '#0f172a' }}>Indian exporter without an EU entity?</strong> You do <strong>not</strong> need TRACES credentials. Keep sharing the <strong>Buyer Compliance Passport</strong> or XML/GeoJSON export so your EU-established importer files under their own account.
        </div>

        {!migrated && (
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '12px 14px', fontSize: 12, color: '#92400e', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <WarningCircle size={16} weight="duotone" style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              Database table missing. Run <code>supabase-migrations/add_operator_traces_credentials.sql</code> in Supabase SQL Editor to enable encrypted multi-tenant storage.
            </span>
          </div>
        )}

        {!encryptionConfigured && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 14px', fontSize: 12, color: '#991b1b', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <WarningCircle size={16} weight="duotone" style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              Server env var <code>TRACES_CREDENTIALS_ENCRYPTION_KEY</code> is not set yet. Set a 64-char hex secret before saving credentials.
            </span>
          </div>
        )}

        {/* Environment selector */}
        <div style={{ display: 'flex', gap: 8 }}>
          {(['acceptance', 'production'] as EnvType[]).map((item) => {
            const active = env === item;
            const hasSaved = items.some((c) => c.environment === item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => setEnv(item)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  border: active ? '1.5px solid #0f4c3a' : '1.5px solid #e2e8f0',
                  background: active ? '#eaf2ee' : '#fff',
                  color: active ? '#0f4c3a' : '#475569',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {item === 'acceptance' ? 'Acceptance (Sandbox)' : 'Production (Live EU)'}
                {hasSaved && (
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
                )}
              </button>
            );
          })}
        </div>

        {/* Last Echo status */}
        {current && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              padding: '10px 14px',
              borderRadius: 10,
              background: current.last_echo_status === 'ok' ? '#f0fdf4' : current.last_echo_status === 'failed' ? '#fef2f2' : '#f8fafc',
              border: `1px solid ${current.last_echo_status === 'ok' ? '#bbf7d0' : current.last_echo_status === 'failed' ? '#fecaca' : '#e2e8f0'}`,
              fontSize: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: current.last_echo_status === 'ok' ? '#166534' : current.last_echo_status === 'failed' ? '#991b1b' : '#475569' }}>
              {current.last_echo_status === 'ok' ? (
                <CheckCircle size={16} weight="duotone" />
              ) : (
                <ShieldCheck size={16} weight="duotone" />
              )}
              <span>
                <strong>Key saved:</strong> <code>{current.key_hint || '••••'}</code>
                {current.last_echo_message ? ` · ${current.last_echo_message}` : ' · Not echo-tested yet'}
              </span>
            </div>
            {current.last_echo_at && (
              <span style={{ fontSize: 11, color: '#64748b' }}>
                {new Date(current.last_echo_at).toLocaleString()}
              </span>
            )}
          </div>
        )}

        {loading ? (
          <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Loading credentials…</p>
        ) : (
          <div className="nx-traces-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={labelStyle}>TRACES Username (EU Login)</label>
              <input
                style={inputStyle}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="operator@company.eu"
                autoComplete="off"
              />
            </div>

            <div>
              <label style={labelStyle}>WebServiceClientId</label>
              <input
                style={{ ...inputStyle, fontFamily: 'monospace' }}
                value={wsClientId}
                onChange={(e) => setWsClientId(e.target.value)}
                placeholder={env === 'acceptance' ? 'eudr-test' : 'assigned-client-id'}
                autoComplete="off"
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>
                Web Service Authentication Key {current ? '(leave blank to keep existing)' : ''}
              </label>
              <input
                type="password"
                style={{ ...inputStyle, fontFamily: 'monospace' }}
                value={webServiceKey}
                onChange={(e) => setWebServiceKey(e.target.value)}
                placeholder={current ? `Saved (${current.key_hint || '••••'}) — paste new key to rotate` : 'Paste key from TRACES -> Web Services Access'}
                autoComplete="new-password"
              />
            </div>

            <div>
              <label style={labelStyle}>Operator Role</label>
              <select
                aria-label="Operator Role"
                style={inputStyle}
                value={operatorRole}
                onChange={(e) => setOperatorRole(e.target.value as RoleType)}
              >
                <option value="OPERATOR">OPERATOR (EU Importer / Exporter)</option>
                <option value="REPRESENTATIVE_OPERATOR">REPRESENTATIVE_OPERATOR (Authorised Rep)</option>
              </select>
              {operatorRole === 'REPRESENTATIVE_OPERATOR' && (
                <p style={{ fontSize: 11, color: '#64748b', margin: '5px 0 0' }}>
                  Requires a written mandate and represented operator details in your DDS XML.
                </p>
              )}
            </div>

            <div>
              <label style={labelStyle}>Operator Access ID (optional, max 16 chars)</label>
              <input
                style={{ ...inputStyle, fontFamily: 'monospace' }}
                value={operatorAccessId}
                onChange={(e) => setOperatorAccessId(e.target.value.slice(0, 16))}
                placeholder="BodyIdentity header if assigned"
                autoComplete="off"
              />
            </div>
          </div>
        )}

        {env === 'production' && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#991b1b', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 12px', cursor: 'pointer' }}>
            <input type="checkbox" checked={prodConfirm} onChange={(e) => setProdConfirm(e.target.checked)} />
            <span>I understand Production credentials submit legally binding Due Diligence Statements to EU customs.</span>
          </label>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', paddingTop: 4 }}>
          <button
            type="button"
            disabled={saving || !migrated || !encryptionConfigured}
            onClick={handleSave}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '9px 18px',
              borderRadius: 10,
              border: 'none',
              background: '#0f4c3a',
              color: '#fff',
              fontSize: 13,
              fontWeight: 700,
              cursor: saving || !migrated || !encryptionConfigured ? 'not-allowed' : 'pointer',
              opacity: saving || !migrated || !encryptionConfigured ? 0.6 : 1,
              fontFamily: 'inherit',
            }}
          >
            <FloppyDisk size={15} weight="duotone" />
            {saving ? 'Encrypting & saving…' : `Save ${env}`}
          </button>

          <button
            type="button"
            disabled={testing || !current}
            onClick={handleTestEcho}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '9px 16px',
              borderRadius: 10,
              border: '1.5px solid #cce0d6',
              background: '#eaf2ee',
              color: '#0f4c3a',
              fontSize: 13,
              fontWeight: 700,
              cursor: testing || !current ? 'not-allowed' : 'pointer',
              opacity: testing || !current ? 0.55 : 1,
              fontFamily: 'inherit',
            }}
          >
            <ArrowClockwise size={15} weight="bold" />
            {testing ? 'Testing Echo…' : 'Test Connection (Echo)'}
          </button>

          {current && (
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 14px',
                borderRadius: 10,
                border: '1.5px solid #fecaca',
                background: '#fff',
                color: '#b91c1c',
                fontSize: 12,
                fontWeight: 700,
                cursor: deleting ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
                marginLeft: 'auto',
              }}
            >
              <Trash size={14} weight="duotone" />
              {deleting ? 'Removing…' : 'Remove'}
            </button>
          )}
        </div>
      </div>
      <style>{`
        @media (max-width: 640px) {
          .nx-traces-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
