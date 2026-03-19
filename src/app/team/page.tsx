'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Users, Plus, X } from 'lucide-react';

interface Invitation {
  id: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
  expires_at: string | null;
}

const STATUS_COLORS: Record<string, string> = {
  pending:   'bg-amber-100 text-amber-700',
  accepted:  'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-400',
  expired:   'bg-red-100 text-red-500',
};

export default function TeamPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [fetching, setFetching] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setFetching(true);
    const { data } = await supabase
      .from('invitations')
      .select('*')
      .eq('invited_by', user.id)
      .order('created_at', { ascending: false });
    setInvitations(data ?? []);
    setFetching(false);
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  const isPaidPlan = user?.plan !== 'Free';

  async function sendInvite() {
    if (!inviteEmail.trim() || !/\S+@\S+\.\S+/.test(inviteEmail)) {
      setError('Enter a valid email address'); return;
    }
    if (!isPaidPlan) { setError('Team invitations require Basic plan or above'); return; }
    setInviting(true); setError(null);
    try {
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { error: e } = await supabase.from('invitations').insert({
        invited_by: user!.id,
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole,
        status: 'pending',
        expires_at: expiresAt,
      });
      if (e) throw e;
      setSuccess(`Invitation sent to ${inviteEmail}`);
      setInviteEmail('');
      setTimeout(() => setSuccess(null), 4000);
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to send invitation');
    } finally {
      setInviting(false);
    }
  }

  async function cancelInvite(id: string) {
    await supabase.from('invitations').update({ status: 'cancelled' }).eq('id', id);
    load();
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
    </div>
  );
  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center gap-3">
          <button onClick={() => router.push('/dashboard')} className="text-gray-500 hover:text-gray-700 text-sm">← Dashboard</button>
          <span className="text-gray-300">/</span>
          <h1 className="text-lg font-bold text-gray-900">Team</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">

        {/* Plan gate */}
        {!isPaidPlan && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-5 flex items-start gap-3">
            <Users size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Team access requires Basic plan or above</p>
              <p className="text-sm text-amber-700 mt-1">Upgrade to invite team members and collaborate on shipments.</p>
              <button onClick={() => router.push('/upgrade')}
                className="mt-3 inline-flex px-4 py-2 bg-amber-700 text-white rounded-lg text-xs font-semibold hover:bg-amber-800">
                Upgrade plan →
              </button>
            </div>
          </div>
        )}

        {/* Invite form */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Invite a team member</h2>
          </div>
          <div className="px-6 py-5 space-y-4">
            {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}
            {success && <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700 font-medium">✓ {success}</div>}
            <div className="flex gap-3">
              <input
                type="email"
                placeholder="colleague@company.com"
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendInvite()}
                disabled={!isPaidPlan}
                className="flex-1 px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none disabled:opacity-50"
              />
              <select
                value={inviteRole}
                onChange={e => setInviteRole(e.target.value)}
                disabled={!isPaidPlan}
                className="px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none disabled:opacity-50"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                onClick={sendInvite}
                disabled={inviting || !isPaidPlan}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800 disabled:opacity-50"
              >
                <Plus size={15} />
                {inviting ? 'Sending…' : 'Invite'}
              </button>
            </div>
            <p className="text-xs text-gray-400">They&apos;ll receive an email invitation valid for 7 days.</p>
          </div>
        </div>

        {/* Invitations list */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">
              Invitations ({invitations.filter(i => i.status === 'pending').length} pending)
            </h2>
          </div>
          {fetching ? (
            <div className="p-5 space-y-3">{[1,2].map(i => <div key={i} className="h-12 bg-gray-100 rounded-lg animate-pulse" />)}</div>
          ) : !invitations.length ? (
            <div className="py-10 text-center text-sm text-gray-400">No invitations sent yet</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {invitations.map(inv => (
                <div key={inv.id} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{inv.email}</p>
                    <p className="text-xs text-gray-400 mt-0.5 capitalize">
                      {inv.role} · Sent {new Date(inv.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[inv.status] ?? STATUS_COLORS.pending}`}>
                      {inv.status}
                    </span>
                    {inv.status === 'pending' && (
                      <button onClick={() => cancelInvite(inv.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                        <X size={15} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
