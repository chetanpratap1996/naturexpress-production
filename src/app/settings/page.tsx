'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Save, LogOut } from 'lucide-react';

type Tab = 'profile' | 'plan' | 'security';

export default function SettingsPage() {
  const router = useRouter();
  const { user, loading, logout } = useApp();
  const [tab, setTab] = useState<Tab>('profile');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    company_name: '',
    contact_person: '',
    company_phone: '',
    company_city: '',
    company_state: '',
    company_pincode: '',
    company_gstin: '',
  });

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  useEffect(() => {
    if (user?.id) loadProfile();
  }, [user?.id]);

  async function loadProfile() {
    const { data } = await supabase.from('users').select('*').eq('id', user!.id).single();
    if (data) {
      setForm({
        company_name: data.company_name ?? '',
        contact_person: data.contact_person ?? '',
        company_phone: data.company_phone ?? '',
        company_city: data.company_city ?? '',
        company_state: data.company_state ?? '',
        company_pincode: data.company_pincode ?? '',
        company_gstin: data.company_gstin ?? '',
      });
    }
  }

  async function save() {
    setSaving(true); setError(null);
    const { error: e } = await supabase.from('users').update({
      ...form,
      updated_at: new Date().toISOString(),
    }).eq('id', user!.id);
    if (e) setError(e.message);
    else { setSaved(true); setTimeout(() => setSaved(false), 3000); }
    setSaving(false);
  }

  async function uploadLogo(file: File) {
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5MB'); return;
    }
    setSaving(true);
    const ext = file.name.split('.').pop();
    const path = `${user!.id}/logo.${ext}`;
    const { error: uploadErr } = await supabase.storage.from('company-assets').upload(path, file, { upsert: true });
    if (uploadErr) { setError(uploadErr.message); setSaving(false); return; }
    const { data: { publicUrl } } = supabase.storage.from('company-assets').getPublicUrl(path);
    await supabase.from('users').update({ logo_url: publicUrl }).eq('id', user!.id);
    setSaved(true); setTimeout(() => setSaved(false), 3000);
    setSaving(false);
  }

  const inp = 'w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none';

  const PLAN_FEATURES: Record<string, string[]> = {
    Free:       ['5 shipments', '20 farmers per shipment', 'Basic satellite checks', 'DDS generation'],
    Basic:      ['25 shipments', '100 farmers per shipment', 'Automated checks', 'Email reminders'],
    Pro:        ['Unlimited shipments', 'Unlimited farmers', 'AI advisor', 'Bulk import', 'API access'],
    Enterprise: ['Everything in Pro', 'SLA guarantee', 'Dedicated support', 'White-label'],
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" /></div>;
  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center gap-3">
          <button onClick={() => router.push('/dashboard')} className="text-gray-500 hover:text-gray-700 text-sm">← Dashboard</button>
          <span className="text-gray-300">/</span>
          <h1 className="text-lg font-bold text-gray-900">Settings</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex gap-6 flex-col lg:flex-row">

          {/* Sidebar */}
          <nav className="lg:w-44 flex-shrink-0 flex lg:flex-col gap-1">
            {([
              { id: 'profile', label: '🏢 Profile' },
              { id: 'plan',    label: '💳 Plan' },
              { id: 'security',label: '🔒 Security' },
            ] as { id: Tab; label: string }[]).map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${tab === t.id ? 'bg-green-700 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                {t.label}
              </button>
            ))}
          </nav>

          {/* Content */}
          <div className="flex-1">
            {saved && <div className="mb-4 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700 font-medium">✓ Changes saved</div>}
            {error && <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

            {tab === 'profile' && (
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h2 className="text-sm font-semibold text-gray-900">Company profile</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Appears on DDS submissions and certificates</p>
                </div>
                <div className="px-6 py-5 space-y-4">
                  {/* Logo */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Company logo</label>
                    <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50">
                      <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) uploadLogo(f); }} />
                      Upload logo (PNG/JPG up to 5MB)
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Company name</label>
                      <input className={inp} value={form.company_name} onChange={e => setForm(p => ({ ...p, company_name: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Contact person</label>
                      <input className={inp} value={form.contact_person} onChange={e => setForm(p => ({ ...p, contact_person: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Phone</label>
                      <input className={inp} value={form.company_phone} onChange={e => setForm(p => ({ ...p, company_phone: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">City</label>
                      <input className={inp} value={form.company_city} onChange={e => setForm(p => ({ ...p, company_city: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">State</label>
                      <input className={inp} value={form.company_state} onChange={e => setForm(p => ({ ...p, company_state: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Pincode</label>
                      <input className={inp} value={form.company_pincode} onChange={e => setForm(p => ({ ...p, company_pincode: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">GSTIN</label>
                      <input className={`${inp} font-mono`} placeholder="29AABCC1234A1Z5" value={form.company_gstin} onChange={e => setForm(p => ({ ...p, company_gstin: e.target.value.toUpperCase() }))} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Email (account)</label>
                    <input className={`${inp} opacity-60 cursor-not-allowed`} value={user.email} disabled />
                  </div>
                </div>
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
                  <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800 disabled:opacity-50">
                    <Save size={14} /> {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </div>
            )}

            {tab === 'plan' && (
              <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1">Current plan</p>
                    <span className="inline-flex items-center rounded-full bg-green-50 border border-green-200 px-3 py-1 text-sm font-semibold text-green-700">
                      {user.plan}
                    </span>
                  </div>
                  {user.plan === 'Free' && (
                    <button onClick={() => router.push('/upgrade')} className="px-4 py-2 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800">
                      Upgrade →
                    </button>
                  )}
                </div>
                <ul className="space-y-2">
                  {(PLAN_FEATURES[user.plan] ?? PLAN_FEATURES.Free).map(f => (
                    <li key={f} className="flex items-center gap-2 text-sm text-gray-700">
                      <span className="text-green-600">✓</span> {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tab === 'security' && (
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h2 className="text-sm font-semibold text-gray-900">Security</h2>
                </div>
                <div className="px-6 py-5 space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-gray-50">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Password</p>
                      <p className="text-xs text-gray-500">Send a password reset email to {user.email}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await supabase.auth.resetPasswordForEmail(user.email);
                        alert('Password reset email sent!');
                      }}
                      className="px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50"
                    >
                      Send reset email
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Sign out</p>
                      <p className="text-xs text-gray-500">Sign out of your account on this device</p>
                    </div>
                    <button onClick={logout} className="flex items-center gap-2 px-3 py-2 border border-red-200 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50">
                      <LogOut size={13} /> Sign out
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
