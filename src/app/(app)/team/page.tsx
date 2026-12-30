'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { UsersThree, Plus, X, EnvelopeSimple, ArrowsClockwise } from '@phosphor-icons/react';
import { toast } from 'sonner';

const IcoUsers  = () => <UsersThree size={20} weight="duotone" color="#f59e0b" />;
const IcoPlus   = () => <Plus size={14} weight="bold" />;
const IcoX      = () => <X size={14} weight="bold" />;
const IcoMail   = () => <EnvelopeSimple size={32} weight="duotone" color="#cbd5e1" />;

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
  <div style={{ height: h, width: w, borderRadius: 6, background: 'linear-gradient(90deg,#f1f5f9 25%,#e5e4de 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'nx-shimmer 1.4s ease infinite' }} />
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

  const userId = user?.id;

  const fetchInvitations = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/team/invitations', {
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
      });
      const json = await res.json();
      if (!res.ok) {
        return { data: [] as Invitation[], error: json.error || 'Unable to load invitations at this time. Please try again.' };
      }
      return { data: (json.invitations ?? []) as Invitation[], error: null };
    } catch {
      return { data: [] as Invitation[], error: 'Unable to load invitations at this time. Please try again.' };
    }
  }, []);

  const load = useCallback(async () => {
    if (!userId) return;
    setFetching(true);
    setError(null);
    const res = await fetchInvitations();
    setError(res.error);
    setInvitations(res.data);
    setFetching(false);
  }, [userId, fetchInvitations]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchInvitations().then(res => {
      if (!active) return;
      setError(res.error);
      setInvitations(res.data);
      setFetching(false);
    });
    return () => { active = false; };
  }, [userId, fetchInvitations]);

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
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/team/invitations', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ id, status: 'cancelled' }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || 'Failed to cancel invitation');
        return;
      }
      toast.success('Invitation cancelled');
      load();
    } catch {
      toast.error('Network error cancelling invitation');
    }
  }

  const inp: React.CSSProperties = {
    padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10,
    fontSize: 13, color: '#0f172a', background: '#f8fafc', outline: 'none',
    fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s',
  };
  const focusIn  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = '#0f4c3a'; e.target.style.background = '#fff'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; };
  const C: React.CSSProperties = { background: '#fff', border: '1px solid #e5e4de', borderRadius: 14, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' };

  if (loading) return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #cce0d6', borderTopColor: '#0f4c3a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  const pendingCount = invitations.filter(i => i.status === 'pending').length;

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', fontFamily: "'Inter',system-ui,sans-serif" }}>

      {/* Topbar */}
      <header id="nx-team-header" style={{ minHeight: 58, background: '#fff', borderBottom: '1px solid #e5e4de', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)', flexWrap: 'wrap', gap: 8 }}>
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
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 8px rgba(15,76,58,0.22)' }}>
                Upgrade to Pro →
              </button>
            </div>
          </div>
        )}

        {/* Active workspace members */}
        {user && (
          <div style={{ ...C, overflow: 'hidden' }}>
            <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Active Members <span style={{ fontWeight: 500, color: '#94a3b8' }}>(1)</span>
              </h2>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: '#eaf2ee', color: '#0f4c3a' }}>{user.plan} Plan</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 22px', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#0f4c3a', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>
                  {(user.companyName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{user.companyName || 'Workspace Owner'}</p>
                  <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>{user.email}</p>
                </div>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: '#dcfce7', color: '#15803d' }}>Owner</span>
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
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px', background: (inviting || !isPaidPlan) ? '#94a3b8' : '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: (inviting || !isPaidPlan) ? 'not-allowed' : 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', boxShadow: (inviting || !isPaidPlan) ? 'none' : '0 2px 10px rgba(15,76,58,0.25)' }}>
                <IcoPlus /> {inviting ? 'Sending…' : 'Invite'}
              </button>
            </div>
            <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>They&apos;ll receive an email invitation valid for 7 days.</p>
          </div>
        </div>

        {/* Invitations list */}
        <div style={{ ...C, overflow: 'hidden' }}>
          <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>
              Invitations <span style={{ fontWeight: 500, color: '#94a3b8' }}>({pendingCount} pending)</span>
            </h2>
            <button onClick={load} disabled={fetching} title="Refresh invitations"
              style={{ display: 'flex', alignItems: 'center', padding: '5px 8px', border: '1px solid #e5e4de', borderRadius: 8, background: '#fafaf8', color: '#5c635e', cursor: fetching ? 'not-allowed' : 'pointer' }}>
              <ArrowsClockwise size={13} weight="bold" style={fetching ? { animation: 'nx-spin 0.8s linear infinite' } : undefined} />
            </button>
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
              {/* Desktop grid */}
              <div className="nx-desktop-only">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px 100px 120px 32px', padding: '9px 22px', background: '#fafaf8', borderBottom: '1px solid #f2f1ec', gap: 8 }}>
                  {['Email','Role','Sent','Status',''].map(h => (
                    <span key={h} style={{ fontSize: 10, fontWeight: 700, color: '#7a827c', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</span>
                  ))}
                </div>
                {invitations.map(inv => {
                  const [sBg, sFg] = STATUS_STYLE[inv.status] ?? STATUS_STYLE.pending;
                  return (
                    <div key={inv.id}
                      style={{ display: 'grid', gridTemplateColumns: '1fr 100px 100px 120px 32px', padding: '13px 22px', gap: 8, borderBottom: '1px solid #f2f1ec', alignItems: 'center', transition: 'background 0.1s' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#fafaf8'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}>
                      <p style={{ fontSize: 13, fontWeight: 600, color: '#141815', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inv.email}</p>
                      <span style={{ fontSize: 12, color: '#5c635e', textTransform: 'capitalize' }}>{inv.role}</span>
                      <span style={{ fontSize: 11, color: '#7a827c' }}>
                        {new Date(inv.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </span>
                      <span style={{ display: 'inline-block', padding: '3px 10px', background: sBg, color: sFg, borderRadius: 20, fontSize: 11, fontWeight: 700, textTransform: 'capitalize', width: 'fit-content' }}>
                        {inv.status}
                      </span>
                      {inv.status === 'pending' ? (
                        <button onClick={() => cancelInvite(inv.id)} title="Cancel invitation"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca39f', padding: 4, display: 'flex', alignItems: 'center', transition: 'color 0.15s' }}
                          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#b91c1c'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = '#9ca39f'; }}>
                          <IcoX />
                        </button>
                      ) : <span />}
                    </div>
                  );
                })}
              </div>

              {/* Mobile card list */}
              <div className="nx-mobile-only">
                {invitations.map((inv, idx) => {
                  const [sBg, sFg] = STATUS_STYLE[inv.status] ?? STATUS_STYLE.pending;
                  return (
                    <div key={inv.id} style={{ padding: '13px 16px', borderBottom: idx < invitations.length - 1 ? '1px solid #f2f1ec' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: 13, fontWeight: 600, color: '#141815', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inv.email}</p>
                        <p style={{ fontSize: 11, color: '#5c635e', margin: '3px 0 0', textTransform: 'capitalize' }}>
                          {inv.role} · Sent {new Date(inv.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <span style={{ display: 'inline-block', padding: '3px 9px', background: sBg, color: sFg, borderRadius: 20, fontSize: 10.5, fontWeight: 700, textTransform: 'capitalize' }}>
                          {inv.status}
                        </span>
                        {inv.status === 'pending' && (
                          <button onClick={() => cancelInvite(inv.id)} aria-label={`Cancel invitation for ${inv.email}`}
                            style={{ width: 30, height: 30, borderRadius: 7, border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <IcoX />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes nx-spin    { to { transform: rotate(360deg); } }
        @keyframes nx-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        * { box-sizing: border-box; }
        @media (max-width: 767px) {
          #nx-team-header { position: static !important; padding: 10px 14px !important; }
          #nx-team-page { padding: 12px 12px !important; }
          #nx-team-invite-row { flex-direction: column !important; gap: 10px !important; }
          #nx-team-invite-row input,
          #nx-team-invite-row select,
          #nx-team-invite-row button { width: 100% !important; }
        }
      `}</style>
    </div>
  );
}
