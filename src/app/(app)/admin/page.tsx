'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import { formatINRFromPaise } from '@/lib/pricing';
import {
  ShieldCheck,
  Users,
  CurrencyInr,
  Heartbeat,
  MagnifyingGlass,
  X,
  CheckCircle,
  WarningCircle,
  CaretLeft,
  ArrowClockwise,
  ClockCounterClockwise,
  Package,
  Leaf,
  FileText,
} from '@phosphor-icons/react';

type Tab = 'overview' | 'users' | 'payments';
type UserFilter = 'all' | 'business' | 'hot' | 'paid' | 'activity' | 'noise';

interface OverviewData {
  kpis: {
    totalAuthUsers: number;
    totalPublicUsers: number;
    missingPublicRow: number;
    confirmedCount: number;
    active7d: number;
    active30d: number;
    businessLeads: number;
    paidUsers: number;
    totalRevenuePaise: number;
    totalShipments: number;
    activeShipments: number;
    deletedShipments: number;
    totalFarmers: number;
    activeFarmers: number;
    deletedFarmers: number;
    totalDds: number;
    activeDds: number;
    auditLogCount: number;
  };
  payments: Array<{
    id: string;
    user_id: string;
    status: string;
    amount_requested: number;
    amount_captured: number | null;
    gateway: string;
    gateway_order_id: string | null;
    gateway_txn_id: string | null;
    created_at: string;
    confirmed_at: string | null;
  }>;
  pricingSync: Array<{
    plan: string;
    canonicalDisplay: string;
    expectedAnnualPaise: number;
    dbAnnualPaise: number | null;
    dbActive: boolean;
    inSync: boolean;
  }>;
  health: {
    razorpay: {
      keyIdSet: boolean;
      keySecretSet: boolean;
      webhookSecretSet: boolean;
      publicKeySet: boolean;
      mode: string;
    };
    email: {
      resendConfigured: boolean;
      founderAlertEmail: string;
    };
  };
}

interface AdminUserRow {
  id: string;
  email: string;
  emailType: 'Internal' | 'Disposable' | 'Business' | 'Personal';
  hasPublicRow: boolean;
  companyName: string;
  contactPerson: string;
  phone: string;
  plan: string;
  billingPeriod: string | null;
  planEndsAt: string | null;
  onboarded: boolean;
  checksUsed: number;
  emailConfirmed: boolean;
  provider: string;
  createdAt: string;
  lastSignInAt: string | null;
  shipments: { active: number; deleted: number; total: number };
  farmers: { active: number; deleted: number; total: number };
  dds: { active: number; deleted: number; total: number };
  totalPaidPaise: number;
  leadScore: number;
}

interface UserDetailData {
  user: {
    id: string;
    email: string;
    emailType: string;
    emailConfirmed: boolean;
    provider: string;
    createdAt: string;
    lastSignInAt: string | null;
    profile: Record<string, unknown> | null;
  };
  shipments: Array<{
    id: string;
    shipment_name: string;
    product_type: string;
    destination_country: string;
    farmer_count: number;
    status: string;
    created_at: string;
    deleted_at: string | null;
  }>;
  farmers: Array<{
    id: string;
    farmer_name: string;
    crop_type: string;
    district: string | null;
    state: string | null;
    satellite_status: string;
    deleted_at: string | null;
  }>;
  dds: Array<{
    id: string;
    status: string;
    reference_number: string | null;
    created_at: string;
    deleted_at: string | null;
  }>;
  payments: Array<{
    id: string;
    status: string;
    amount_requested: number;
    amount_captured: number | null;
    gateway_order_id: string | null;
    created_at: string;
  }>;
  auditLog: Array<{
    id: string;
    action: string;
    table_name: string;
    record_id: string;
    new_values: Record<string, unknown> | null;
    created_at: string;
  }>;
}

function fmtDate(d: string | null | undefined): string {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function emailTypeBadge(type: string) {
  const styles: Record<string, { bg: string; fg: string; bd: string }> = {
    Business: { bg: '#eaf2ee', fg: '#0f4c3a', bd: '#cce0d6' },
    Personal: { bg: '#eff6ff', fg: '#1d4ed8', bd: '#bfdbfe' },
    Disposable: { bg: '#fef2f2', fg: '#b91c1c', bd: '#fecaca' },
    Internal: { bg: '#f1f5f9', fg: '#475569', bd: '#cbd5e1' },
  };
  const s = styles[type] ?? styles.Personal;
  return (
    <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: s.bg, color: s.fg, border: `1px solid ${s.bd}` }}>
      {type}
    </span>
  );
}

export default function AdminCommandCenterPage() {
  const router = useRouter();
  const { user, loading } = useApp();

  const [tab, setTab] = useState<Tab>('overview');
  const [filter, setFilter] = useState<UserFilter>('all');
  const [search, setSearch] = useState('');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [fetching, setFetching] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [detail, setDetail] = useState<UserDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [planForm, setPlanForm] = useState({ plan: 'Pro', billing_period: 'annual', plan_ends_at: '', deal_note: '' });
  const [planSaving, setPlanSaving] = useState(false);
  const [planSavedMsg, setPlanSavedMsg] = useState('');

  const getToken = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  }, []);

  const loadAll = useCallback(async () => {
    setFetching(true);
    setErrMsg('');
    try {
      const token = await getToken();
      if (!token) {
        router.replace('/login');
        return;
      }
      const headers = { Authorization: `Bearer ${token}` };
      const [ovRes, uRes] = await Promise.all([
        fetch('/api/admin/overview', { headers }),
        fetch('/api/admin/users', { headers }),
      ]);

      if (ovRes.status === 403 || uRes.status === 403) {
        setAccessDenied(true);
        setFetching(false);
        return;
      }
      if (!ovRes.ok || !uRes.ok) {
        throw new Error('Failed to load admin data');
      }
      const ovJson = (await ovRes.json()) as OverviewData;
      const uJson = (await uRes.json()) as { users: AdminUserRow[] };
      setOverview(ovJson);
      setUsers(uJson.users);
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Failed to load admin data');
    } finally {
      setFetching(false);
    }
  }, [getToken, router]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
      return;
    }
    if (!loading && user) {
      void loadAll();
    }
  }, [loading, user, router, loadAll]);

  async function openUserDetail(id: string) {
    setSelectedUserId(id);
    setDetail(null);
    setDetailLoading(true);
    setPlanSavedMsg('');
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch(`/api/admin/users/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as UserDetailData;
        setDetail(data);
        const prof = data.user.profile;
        setPlanForm({
          plan: String(prof?.plan ?? 'Free'),
          billing_period: String(prof?.billing_period ?? 'annual'),
          plan_ends_at: prof?.plan_ends_at ? String(prof.plan_ends_at).slice(0, 10) : '',
          deal_note: '',
        });
      }
    } finally {
      setDetailLoading(false);
    }
  }

  async function handlePlanOverride(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUserId) return;
    setPlanSaving(true);
    setPlanSavedMsg('');
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch(`/api/admin/users/${selectedUserId}/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          plan: planForm.plan,
          billing_period: planForm.billing_period,
          plan_ends_at: planForm.plan_ends_at ? new Date(planForm.plan_ends_at).toISOString() : null,
          deal_note: planForm.deal_note,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPlanSavedMsg(`Error: ${json.error || 'Failed'}`);
      } else {
        setPlanSavedMsg(`Updated to ${planForm.plan}. Logged in audit_log.`);
        await loadAll();
        await openUserDetail(selectedUserId);
      }
    } finally {
      setPlanSaving(false);
    }
  }

  if (accessDenied) {
    return (
      <div style={{ minHeight: '100dvh', background: '#f7f7f4', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ background: '#fff', border: '1px solid #fecaca', borderRadius: 16, padding: 32, maxWidth: 420, textAlign: 'center' }}>
          <WarningCircle size={40} weight="duotone" color="#b91c1c" />
          <h1 style={{ fontSize: 20, fontWeight: 800, color: '#0d1411', margin: '12px 0 6px' }}>Admin Access Required</h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>This command center is restricted to NatureXpress administrators.</p>
          <button onClick={() => router.push('/dashboard')} style={{ padding: '10px 18px', borderRadius: 10, border: 'none', background: '#0f4c3a', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (q) {
      const hay = `${u.email} ${u.companyName} ${u.contactPerson} ${u.plan}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filter === 'business') return u.emailType === 'Business';
    if (filter === 'hot') return u.leadScore >= 40;
    if (filter === 'paid') return u.plan !== 'Free';
    if (filter === 'activity') return u.shipments.total > 0 || u.farmers.total > 0 || u.dds.total > 0;
    if (filter === 'noise') return u.emailType === 'Disposable' || u.emailType === 'Internal';
    return true;
  });

  const hotLeads = users.filter((u) => u.leadScore >= 40 && u.emailType !== 'Internal').slice(0, 6);

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', fontFamily: "'Inter',system-ui,sans-serif", paddingBottom: 64 }}>
      {/* Header */}
      <header style={{ background: '#0d1411', color: '#fff', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #0f4c3a' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button onClick={() => router.push('/dashboard')} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.08)', border: 'none', color: '#e2e8f0', borderRadius: 8, padding: '6px 10px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
            <CaretLeft size={14} weight="bold" /> App
          </button>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={18} weight="duotone" color="#34d399" /> Admin Command Center
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>Leads · Activity Timeline · Custom Plans · Razorpay Health</div>
          </div>
        </div>
        <button onClick={() => void loadAll()} disabled={fetching} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#0f4c3a', border: 'none', color: '#fff', borderRadius: 8, padding: '8px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
          <ArrowClockwise size={14} weight="bold" /> {fetching ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      <main style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 20px 0' }}>
        {/* Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
          {([
            ['overview', 'Overview', Heartbeat],
            ['users', `Users & Leads (${users.length})`, Users],
            ['payments', 'Payments & Pricing', CurrencyInr],
          ] as const).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 7,
                padding: '9px 16px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer',
                border: tab === key ? '1px solid #0f4c3a' : '1px solid #e5e4de',
                background: tab === key ? '#0f4c3a' : '#fff',
                color: tab === key ? '#fff' : '#334155',
              }}
            >
              <Icon size={16} weight="duotone" /> {label}
            </button>
          ))}
        </div>

        {errMsg && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: 12, borderRadius: 10, fontSize: 13, marginBottom: 16 }}>
            {errMsg}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === 'overview' && overview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
              {[
                { label: 'Auth Users', val: overview.kpis.totalAuthUsers, sub: `${overview.kpis.confirmedCount} confirmed · ${overview.kpis.missingPublicRow} auth-only` },
                { label: 'Business Leads', val: overview.kpis.businessLeads, sub: 'Non-gmail corporate domains' },
                { label: 'Active (30d)', val: overview.kpis.active30d, sub: `${overview.kpis.active7d} in last 7 days` },
                { label: 'Revenue Captured', val: formatINRFromPaise(overview.kpis.totalRevenuePaise), sub: `${overview.kpis.paidUsers} paid users` },
                { label: 'Shipments', val: overview.kpis.totalShipments, sub: `${overview.kpis.activeShipments} active · ${overview.kpis.deletedShipments} deleted` },
                { label: 'Farmers / Plots', val: overview.kpis.totalFarmers, sub: `${overview.kpis.activeFarmers} active · ${overview.kpis.deletedFarmers} deleted` },
              ].map((k) => (
                <div key={k.label} style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 14, padding: 18 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b' }}>{k.label}</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#0d1411', margin: '4px 0' }}>{k.val}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>{k.sub}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
              {/* Razorpay & Email Health */}
              <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 16, padding: 20 }}>
                <h2 style={{ fontSize: 14, fontWeight: 800, color: '#0d1411', margin: '0 0 14px' }}>System &amp; Integration Health</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                  <HealthRow ok={overview.health.razorpay.keyIdSet && overview.health.razorpay.keySecretSet} label={`Razorpay Keys (${overview.health.razorpay.mode})`} />
                  <HealthRow ok={overview.health.razorpay.webhookSecretSet} label="Razorpay Webhook Secret" />
                  <HealthRow ok={overview.health.razorpay.publicKeySet} label="Public Razorpay Key ID" />
                  <HealthRow ok={overview.health.email.resendConfigured} label={`Resend Alerts → ${overview.health.email.founderAlertEmail}`} />
                  <HealthRow ok={overview.pricingSync.every((p) => p.inSync)} label="DB plan_pricing synced with code" />
                </div>
              </div>

              {/* Hot Leads */}
              <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 16, padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h2 style={{ fontSize: 14, fontWeight: 800, color: '#0d1411', margin: 0 }}>Hot External Leads</h2>
                  <button onClick={() => { setTab('users'); setFilter('hot'); }} style={{ fontSize: 12, fontWeight: 700, color: '#0f4c3a', background: 'none', border: 'none', cursor: 'pointer' }}>
                    View all →
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {hotLeads.length === 0 && <div style={{ fontSize: 13, color: '#64748b' }}>No external hot leads yet.</div>}
                  {hotLeads.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => void openUserDetail(u.id)}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 10, border: '1px solid #e5e4de', background: '#fafaf8', cursor: 'pointer', textAlign: 'left' }}
                    >
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0d1411' }}>{u.email}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>
                          {u.companyName || 'No company yet'} · {u.shipments.total} ship / {u.farmers.total} farm / {u.dds.total} DDS
                        </div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#0f4c3a', background: '#eaf2ee', padding: '3px 9px', borderRadius: 99 }}>
                        Score {u.leadScore}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* USERS & LEADS TAB */}
        {tab === 'users' && (
          <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ padding: 16, borderBottom: '1px solid #e5e4de', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ position: 'relative', minWidth: 260 }}>
                <MagnifyingGlass size={15} color="#64748b" style={{ position: 'absolute', left: 10, top: 10 }} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search email, company, plan…"
                  style={{ width: '100%', padding: '8px 12px 8px 32px', borderRadius: 8, border: '1px solid #e5e4de', fontSize: 13 }}
                />
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {([
                  ['all', 'All'],
                  ['business', 'Business'],
                  ['hot', 'Hot Leads'],
                  ['activity', 'With Activity'],
                  ['paid', 'Paid'],
                  ['noise', 'Internal/Temp'],
                ] as const).map(([k, lbl]) => (
                  <button
                    key={k}
                    onClick={() => setFilter(k)}
                    style={{
                      padding: '6px 12px', borderRadius: 99, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                      border: filter === k ? '1px solid #0f4c3a' : '1px solid #e5e4de',
                      background: filter === k ? '#eaf2ee' : '#fff',
                      color: filter === k ? '#0f4c3a' : '#475569',
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#fafaf8', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e5e4de' }}>
                    <th style={{ padding: '10px 14px' }}>User / Company</th>
                    <th style={{ padding: '10px 10px' }}>Type</th>
                    <th style={{ padding: '10px 10px' }}>Plan</th>
                    <th style={{ padding: '10px 10px' }}>Activity (Total / Del)</th>
                    <th style={{ padding: '10px 10px' }}>Last Login</th>
                    <th style={{ padding: '10px 10px' }}>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr
                      key={u.id}
                      onClick={() => void openUserDetail(u.id)}
                      style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}
                    >
                      <td style={{ padding: '11px 14px' }}>
                        <div style={{ fontWeight: 700, color: '#0d1411' }}>{u.email}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>
                          {u.companyName || '—'} · {u.provider} {u.emailConfirmed ? '· ✓' : '· Unconfirmed'} {!u.hasPublicRow && '· Auth-only'}
                        </div>
                      </td>
                      <td style={{ padding: '10px' }}>{emailTypeBadge(u.emailType)}</td>
                      <td style={{ padding: '10px' }}>
                        <span style={{ fontWeight: 700, color: u.plan === 'Free' ? '#64748b' : '#0f4c3a' }}>{u.plan}</span>
                      </td>
                      <td style={{ padding: '10px', color: '#334155' }}>
                        {u.shipments.total} ship · {u.farmers.total} farm · {u.dds.total} DDS
                        {(u.shipments.deleted > 0 || u.farmers.deleted > 0) && (
                          <span style={{ marginLeft: 6, fontSize: 10, color: '#b45309', background: '#fef3c7', padding: '1px 5px', borderRadius: 4 }}>
                            {u.shipments.deleted}s/{u.farmers.deleted}f del
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '10px', color: '#64748b' }}>{fmtDate(u.lastSignInAt)}</td>
                      <td style={{ padding: '10px', fontWeight: 800, color: u.leadScore >= 40 ? '#0f4c3a' : '#94a3b8' }}>
                        {u.leadScore}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PAYMENTS & PRICING TAB */}
        {tab === 'payments' && overview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 16, padding: 20 }}>
              <h2 style={{ fontSize: 14, fontWeight: 800, color: '#0d1411', margin: '0 0 12px' }}>Pricing Sync Audit (Code vs Supabase `plan_pricing`)</h2>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#fafaf8', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e5e4de' }}>
                    <th style={{ padding: '8px 12px' }}>Plan</th>
                    <th style={{ padding: '8px 12px' }}>Canonical Price</th>
                    <th style={{ padding: '8px 12px' }}>DB Annual Value</th>
                    <th style={{ padding: '8px 12px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.pricingSync.map((row) => (
                    <tr key={row.plan} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>{row.plan}</td>
                      <td style={{ padding: '10px 12px' }}>{row.canonicalDisplay}</td>
                      <td style={{ padding: '10px 12px' }}>{row.dbAnnualPaise !== null ? formatINRFromPaise(row.dbAnnualPaise) : 'Missing'}</td>
                      <td style={{ padding: '10px 12px' }}>
                        {row.inSync ? (
                          <span style={{ color: '#0f4c3a', fontWeight: 700 }}>✓ Synced</span>
                        ) : (
                          <span style={{ color: '#b91c1c', fontWeight: 700 }}>Mismatch</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 16, padding: 20 }}>
              <h2 style={{ fontSize: 14, fontWeight: 800, color: '#0d1411', margin: '0 0 12px' }}>Razorpay Payments ({overview.payments.length})</h2>
              {overview.payments.length === 0 ? (
                <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>No Razorpay orders created yet. Ready for live checkout.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: '#fafaf8', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e5e4de' }}>
                      <th style={{ padding: '8px 12px' }}>Order ID</th>
                      <th style={{ padding: '8px 12px' }}>Status</th>
                      <th style={{ padding: '8px 12px' }}>Requested</th>
                      <th style={{ padding: '8px 12px' }}>Captured</th>
                      <th style={{ padding: '8px 12px' }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.payments.map((p) => (
                      <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '9px 12px', fontFamily: 'monospace' }}>{p.gateway_order_id || '—'}</td>
                        <td style={{ padding: '9px 12px', fontWeight: 700 }}>{p.status}</td>
                        <td style={{ padding: '9px 12px' }}>{formatINRFromPaise(p.amount_requested)}</td>
                        <td style={{ padding: '9px 12px' }}>{p.amount_captured ? formatINRFromPaise(p.amount_captured) : '—'}</td>
                        <td style={{ padding: '9px 12px' }}>{fmtDate(p.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </main>

      {/* USER DETAIL DRAWER */}
      {selectedUserId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(13,20,17,0.45)', zIndex: 50, display: 'flex', justifyContent: 'flex-end' }} onClick={() => setSelectedUserId(null)}>
          <div style={{ width: '100%', maxWidth: 540, background: '#fff', height: '100%', overflowY: 'auto', padding: 24, boxShadow: '-8px 0 32px rgba(0,0,0,0.18)' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: '#0d1411' }}>User Activity &amp; Plan Control</h2>
              <button onClick={() => setSelectedUserId(null)} style={{ background: '#f1f5f9', border: 'none', borderRadius: 8, padding: 6, cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            {detailLoading || !detail ? (
              <p style={{ fontSize: 13, color: '#64748b' }}>Loading user timeline…</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ background: '#fafaf8', border: '1px solid #e5e4de', borderRadius: 12, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontWeight: 800, fontSize: 14, color: '#0d1411' }}>{detail.user.email}</div>
                    {emailTypeBadge(detail.user.emailType)}
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                    Company: <strong>{String(detail.user.profile?.company_name || '—')}</strong> · Phone: <strong>{String(detail.user.profile?.company_phone || '—')}</strong>
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                    Joined {fmtDate(detail.user.createdAt)} · Last login {fmtDate(detail.user.lastSignInAt)} · Plan: <strong>{String(detail.user.profile?.plan || 'Free')}</strong>
                  </div>
                </div>

                {/* Manual Plan Grant (Customized SaaS / Offline GST deals) */}
                {detail.user.profile && (
                  <form onSubmit={handlePlanOverride} style={{ background: '#eaf2ee', border: '1px solid #cce0d6', borderRadius: 12, padding: 14 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#0f4c3a', marginBottom: 10 }}>Manual Plan / Custom Sprint Override</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, marginBottom: 8 }}>
                      <select value={planForm.plan} onChange={(e) => setPlanForm({ ...planForm, plan: e.target.value })} style={{ padding: 8, borderRadius: 8, border: '1px solid #cce0d6', fontSize: 12.5 }}>
                        <option value="Free">Free</option>
                        <option value="Growth">Growth</option>
                        <option value="Pro">Pro</option>
                        <option value="Enterprise">Enterprise / White-Label</option>
                      </select>
                      <input type="date" value={planForm.plan_ends_at} onChange={(e) => setPlanForm({ ...planForm, plan_ends_at: e.target.value })} style={{ padding: 8, borderRadius: 8, border: '1px solid #cce0d6', fontSize: 12.5 }} />
                    </div>
                    <input
                      placeholder="Invoice / deal note (e.g., GST #INV-2026-04, Dec 31 Sprint)"
                      value={planForm.deal_note}
                      onChange={(e) => setPlanForm({ ...planForm, deal_note: e.target.value })}
                      style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #cce0d6', fontSize: 12.5, marginBottom: 8 }}
                    />
                    <button type="submit" disabled={planSaving} style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: 'none', background: '#0f4c3a', color: '#fff', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
                      {planSaving ? 'Saving…' : 'Update Plan & Log Audit'}
                    </button>
                    {planSavedMsg && <div style={{ fontSize: 11.5, color: '#0f4c3a', marginTop: 6, fontWeight: 600 }}>{planSavedMsg}</div>}
                  </form>
                )}

                {/* Counts */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(84px, 1fr))', gap: 8, textAlign: 'center' }}>
                  <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 10, padding: 10 }}>
                    <Package size={18} color="#0f4c3a" />
                    <div style={{ fontSize: 18, fontWeight: 800 }}>{detail.shipments.length}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>Shipments</div>
                  </div>
                  <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 10, padding: 10 }}>
                    <Leaf size={18} color="#0f4c3a" />
                    <div style={{ fontSize: 18, fontWeight: 800 }}>{detail.farmers.length}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>Farmers</div>
                  </div>
                  <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 10, padding: 10 }}>
                    <FileText size={18} color="#0f4c3a" />
                    <div style={{ fontSize: 18, fontWeight: 800 }}>{detail.dds.length}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>DDS</div>
                  </div>
                </div>

                {/* Shipments list */}
                {detail.shipments.length > 0 && (
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#0d1411', marginBottom: 6 }}>Shipments</div>
                    {detail.shipments.map((s) => (
                      <div key={s.id} style={{ fontSize: 12, padding: '7px 10px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between' }}>
                        <span><strong>{s.shipment_name}</strong> ({s.product_type} → {s.destination_country})</span>
                        <span style={{ color: s.deleted_at ? '#b45309' : '#64748b' }}>{s.deleted_at ? 'deleted' : s.status} · {s.farmer_count}f</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Audit Timeline */}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#0d1411', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <ClockCounterClockwise size={15} /> Activity Timeline (latest 100 events)
                  </div>
                  <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid #e5e4de', borderRadius: 10 }}>
                    {detail.auditLog.length === 0 && <div style={{ padding: 12, fontSize: 12, color: '#64748b' }}>No audit events recorded.</div>}
                    {detail.auditLog.map((a) => (
                      <div key={a.id} style={{ padding: '8px 12px', borderBottom: '1px solid #f1f5f9', fontSize: 11.5, display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span><strong>{a.action}</strong> on <code>{a.table_name}</code></span>
                        <span style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{fmtDate(a.created_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function HealthRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
      <span style={{ color: '#334155' }}>{label}</span>
      {ok ? (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#0f4c3a', fontWeight: 700, fontSize: 12 }}>
          <CheckCircle size={15} weight="fill" /> OK
        </span>
      ) : (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#b91c1c', fontWeight: 700, fontSize: 12 }}>
          <WarningCircle size={15} weight="fill" /> Check
        </span>
      )}
    </div>
  );
}
