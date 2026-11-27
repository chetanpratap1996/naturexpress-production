'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

// ─── SVG icons ────────────────────────────────────────────────────────────────
const IcoUsers  = () => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const IcoPlus   = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IcoX      = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const IcoMail   = () => <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>;

const STATUS_STYLE: Record<string, [string, string]> = {
  pending:   ['#fef3c7', '#92400e'],
  accepted:  ['#dcfce7', '#15803d'],
  cancelled: ['#f1f5f9', '#94a3b8'],
  expired:   ['#fee2e2', '#b91c1c'],
};

interface Invitation {
  id: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
  expires_at: string | null;
}

const Skel = ({ h = 14, w = '100%' }: { h?: number; w?: string }) => (
  <div style={{ height: h, width: w, borderRadius: 6, background: 'linear-gradient(90deg,#f1f5f9 25%,#e4eaf4 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'nx-shimmer 1.4s ease infinite' }} />
);

export default function TeamPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [fetching, setFetching]     = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole]   = useState('member');
  const [inviting, setInviting]       = useState(false);
  const [error, setError]             = useState<string | null>(null);
  const [success, setSuccess]         = useState<string | null>(null);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setFetching(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/team/invitations', {
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Unable to load invitations at this time. Please try again.');
        setInvitations([]);
      } else {
        setInvitations(json.invitations ?? []);
      }
    } catch {
      setError('Unable to load invitations at this time. Please try again.');
    }
    setFetching(false);
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  const isPaidPlan = user?.plan !== 'Free';

  async function sendInvite() {
    if (!inviteEmail.trim() || !/\S+@\S+\.\S+/.test(inviteEmail)) {
      setError('Enter a valid email address'); return;
    }
    if (!isPaidPlan) { setError('Team invitations require Pro plan or above'); return; }
    if (!user?.id) return;
    setInviting(true); setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/team/invitations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ email: inviteEmail.trim().toLowerCase(), role: inviteRole }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to send invitation');
      setSuccess(`Invitation sent to ${inviteEmail}`);
      setInviteEmail('');
      setTimeout(() => setSuccess(null), 4000);
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to send invitation');
    } finally { setInviting(false); }
  }

  async function cancelInvite(id: string) {
    const { data: { session } } = await supabase.auth.getSession();
    await fetch('/api/team/invitations', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
      },
      body: JSON.stringify({ id, status: 'cancelled' }),
    });
    load();
  }

  const inp: React.CSSProperties = {
    padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10,
    fontSize: 13, color: '#0f172a', background: '#f8fafc', outline: 'none',
    fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s',
  };
  const focusIn  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; };
  const C: React.CSSProperties = { background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' };

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  const pendingCount = invitations.filter(i => i.status === 'pending').length;

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', fontFamily: "'Inter',system-ui,sans-serif" }}>

      {/* Topbar */}
      <header style={{ height: 60, background: '#fff', borderBottom: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>Team</h1>
          <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{pendingCount} pending invitation{pendingCount !== 1 ? 's' : ''}</p>
        </div>
      </header>

      <div id="nx-team-page" style={{ maxWidth: 780, margin: '0 auto', padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Plan gate */}
        {!isPaidPlan && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 14, padding: '16px 20px' }}>
            <div style={{ flexShrink: 0, marginTop: 1 }}><IcoUsers /></div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: '#92400e', margin: '0 0 4px' }}>Team access requires Pro plan</p>
              <p style={{ fontSize: 13, color: '#b45309', margin: '0 0 12px', lineHeight: 1.5 }}>Upgrade to Pro to invite team members and collaborate on shipments.</p>
              <button onClick={() => router.push('/plans')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', background: 'linear-gradient(135deg,#d97706,#f59e0b)', color: '#fff', border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 8px rgba(217,119,6,0.3)' }}>
                Upgrade to Pro →
              </button>
            </div>
          </div>
        )}

        {/* Invite form */}
        <div style={{ ...C, overflow: 'hidden' }}>
          <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9' }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>Invite a team member</h2>
          </div>
          <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#b91c1c' }}>{error}</div>
            )}
            {success && (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#15803d', fontWeight: 600 }}>✓ {success}</div>
            )}
            <div id="nx-team-invite-row" style={{ display: 'flex', gap: 10 }}>
              <input
                type="email" placeholder="colleague@company.com"
                value={inviteEmail}
                onChange={e => { setInviteEmail(e.target.value); setError(null); }}
                onKeyDown={e => e.key === 'Enter' && sendInvite()}
                disabled={!isPaidPlan}
                style={{ ...inp, flex: 1, opacity: isPaidPlan ? 1 : 0.5 }}
                onFocus={focusIn} onBlur={focusOut}
              />
              <select
                value={inviteRole}
                onChange={e => setInviteRole(e.target.value)}
                disabled={!isPaidPlan}
                style={{ ...inp, width: 110, appearance: 'none', opacity: isPaidPlan ? 1 : 0.5 }}
                onFocus={focusIn} onBlur={focusOut}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                onClick={sendInvite}
                disabled={inviting || !isPaidPlan}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px', background: (inviting || !isPaidPlan) ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: (inviting || !isPaidPlan) ? 'not-allowed' : 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', boxShadow: (inviting || !isPaidPlan) ? 'none' : '0 2px 10px rgba(26,86,219,0.28)' }}>
                <IcoPlus /> {inviting ? 'Sending…' : 'Invite'}
              </button>
            </div>
            <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>They&apos;ll receive an email invitation valid for 7 days.</p>
          </div>
        </div>

        {/* Invitations list */}
        <div style={{ ...C, overflow: 'hidden' }}>
          <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9' }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>
              Invitations <span style={{ fontWeight: 500, color: '#94a3b8' }}>({pendingCount} pending)</span>
            </h2>
          </div>

          {fetching ? (
            <div style={{ padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3].map(i => <Skel key={i} h={48} />)}
            </div>
          ) : invitations.length === 0 ? (
            <div style={{ padding: '48px 24px', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}><IcoMail /></div>
              <p style={{ fontSize: 13, color: '#94a3b8', margin: 0 }}>No invitations sent yet</p>
            </div>
          ) : (
            <div>
              {/* Header */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px 100px 120px 32px', padding: '9px 22px', background: '#fafbfd', borderBottom: '1px solid #f0f4ff', gap: 8 }}>
                {['Email','Role','Sent','Status',''].map(h => (
                  <span key={h} style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</span>
                ))}
              </div>
              {invitations.map(inv => {
                const [sBg, sFg] = STATUS_STYLE[inv.status] ?? STATUS_STYLE.pending;
                return (
                  <div key={inv.id}
                    style={{ display: 'grid', gridTemplateColumns: '1fr 100px 100px 120px 32px', padding: '13px 22px', gap: 8, borderBottom: '1px solid #f8fafc', alignItems: 'center', transition: 'background 0.1s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#f8fafc'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inv.email}</p>
                    <span style={{ fontSize: 12, color: '#475569', textTransform: 'capitalize' }}>{inv.role}</span>
                    <span style={{ fontSize: 11, color: '#94a3b8' }}>
                      {new Date(inv.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                    <span style={{ display: 'inline-block', padding: '3px 10px', background: sBg, color: sFg, borderRadius: 20, fontSize: 11, fontWeight: 700, textTransform: 'capitalize', width: 'fit-content' }}>
                      {inv.status}
                    </span>
                    {inv.status === 'pending' ? (
                      <button onClick={() => cancelInvite(inv.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#cbd5e1', padding: 4, display: 'flex', alignItems: 'center', transition: 'color 0.15s' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#ef4444'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = '#cbd5e1'; }}>
                        <IcoX />
                      </button>
                    ) : <span />}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes nx-spin    { to { transform: rotate(360deg); } }
        @keyframes nx-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        * { box-sizing: border-box; }
        @media (max-width: 767px) {
          #nx-team-page { padding: 14px !important; }
          #nx-team-invite-row { flex-direction: column !important; gap: 10px !important; }
          #nx-team-invite-row input,
          #nx-team-invite-row select,
          #nx-team-invite-row button { width: 100% !important; }
        }
      `}</style>
    </div>
  );
}
