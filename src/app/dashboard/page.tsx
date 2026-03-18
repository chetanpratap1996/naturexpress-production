'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@supabase/supabase-js'
import OnboardingWizard from '@/components/onboarding/OnboardingWizard'

// ─── Types ───────────────────────────────────────────────────────────────────

interface DashboardData {
  user: {
    id: string
    email: string
    company_name: string
    plan: string
    onboarded: boolean
    logo_url: string | null
    company_city: string | null
    company_state: string | null
  }
  metrics: {
    total_shipments: number
    active_shipments: number
    completed_shipments: number
    total_farmers: number
    compliant_farmers: number
    risk_farmers: number
    pending_checks: number
    total_dds: number
    submitted_dds: number
    overall_compliance_pct: number | null
  }
  recent_shipments: Array<{
    id: string
    shipment_name: string
    status: string
    payment_status: string
    farmer_count: number
    compliance_score: number
    risk_level: string
    created_at: string
  }>
  pending_satellite: Array<{
    id: string
    farmer_name: string
    village: string
    district: string
    shipment_id: string
    satellite_status: string
    gps_verified: boolean
  }>
  recent_dds: Array<{
    id: string
    reference_number: string
    buyer_name: string
    status: string
    created_at: string
  }>
}

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function MetricCard({
  label, value, sub, color = 'default',
}: {
  label: string
  value: string | number
  sub?: string
  color?: 'default' | 'green' | 'red' | 'yellow' | 'blue'
}) {
  const valueClass = {
    default: 'text-gray-900',
    green:   'text-green-700',
    red:     'text-red-600',
    yellow:  'text-amber-600',
    blue:    'text-blue-700',
  }[color]

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-semibold ${valueClass}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4 animate-pulse">
      <div className="h-3 w-24 bg-gray-100 rounded mb-3" />
      <div className="h-7 w-16 bg-gray-200 rounded" />
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    draft:       'bg-gray-100 text-gray-600',
    processing:  'bg-blue-100 text-blue-700',
    completed:   'bg-green-100 text-green-700',
    paid:        'bg-emerald-100 text-emerald-700',
    Low:         'bg-green-100 text-green-700',
    Medium:      'bg-amber-100 text-amber-700',
    High:        'bg-red-100 text-red-700',
    Critical:    'bg-red-200 text-red-800',
    Pending:     'bg-gray-100 text-gray-600',
    compliant:   'bg-green-100 text-green-700',
    risk:        'bg-red-100 text-red-700',
    pending:     'bg-gray-100 text-gray-500',
    Submitted:   'bg-green-100 text-green-700',
    Draft:       'bg-gray-100 text-gray-600',
  }
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${map[status] ?? 'bg-gray-100 text-gray-600'}`}>
      {status}
    </span>
  )
}

function ComplianceBar({ pct }: { pct: number }) {
  const color = pct >= 80 ? 'bg-green-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500'
  const textColor = pct >= 80 ? 'text-green-700' : pct >= 50 ? 'text-amber-700' : 'text-red-600'
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-sm font-semibold tabular-nums ${textColor}`}>{pct}%</span>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const supabase = getSupabase()
      const { data: result, error: rpcErr } = await supabase.rpc('get_dashboard_data')
      if (rpcErr) throw rpcErr
      const d = result as DashboardData
      setData(d)
      if (d.user && d.user.onboarded === false) {
        setShowOnboarding(true)
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // Real-time satellite updates
  useEffect(() => {
    const supabase = getSupabase()
    const channel = supabase
      .channel('dashboard-rt')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'shipment_farmers' }, () => load())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [load])

  if (error) {
    return (
      <div className="p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error} — <button onClick={load} className="underline">Retry</button>
        </div>
      </div>
    )
  }

  const m = data?.metrics
  const pct = m?.overall_compliance_pct ?? null

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">

      {/* Onboarding wizard overlay */}
      {showOnboarding && data?.user && (
        <OnboardingWizard
          userId={data.user.id}
          onComplete={() => { setShowOnboarding(false); load() }}
        />
      )}

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {loading ? (
              <span className="inline-block h-7 w-48 animate-pulse rounded bg-gray-200" />
            ) : (
              `Welcome back${data?.user?.company_name ? ', ' + data.user.company_name : ''}`
            )}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {loading ? '' : `${data?.user?.plan ?? 'Free'} plan · EUDR Compliance Dashboard`}
          </p>
        </div>
        <a
          href="/shipments/new"
          className="inline-flex items-center gap-2 rounded-lg bg-green-900 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 transition"
        >
          + New shipment
        </a>
      </div>

      {/* Overall compliance bar */}
      {(loading || pct !== null) && (
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Overall compliance</span>
            {!loading && pct !== null && (
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                pct >= 80 ? 'bg-green-100 text-green-700' :
                pct >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-600'
              }`}>
                {pct >= 80 ? 'On track' : pct >= 50 ? 'Needs attention' : 'At risk'}
              </span>
            )}
          </div>
          {loading ? (
            <div className="h-2 w-full rounded-full bg-gray-100 animate-pulse" />
          ) : pct !== null ? (
            <ComplianceBar pct={pct} />
          ) : (
            <p className="text-sm text-gray-400">No satellite checks run yet</p>
          )}
        </div>
      )}

      {/* Metric grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {loading ? (
          Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <MetricCard label="Total shipments"    value={m?.total_shipments ?? 0}    sub={`${m?.active_shipments ?? 0} active`} />
            <MetricCard label="Farmers registered" value={m?.total_farmers ?? 0}      sub={`${m?.compliant_farmers ?? 0} compliant`}   color="green" />
            <MetricCard label="Pending checks"     value={m?.pending_checks ?? 0}     sub="awaiting satellite"                           color={(m?.pending_checks ?? 0) > 0 ? 'yellow' : 'default'} />
            <MetricCard label="At-risk farmers"    value={m?.risk_farmers ?? 0}       sub="deforestation detected"                       color={(m?.risk_farmers ?? 0) > 0 ? 'red' : 'default'} />
            <MetricCard label="DDS submitted"      value={m?.submitted_dds ?? 0}      sub={`of ${m?.total_dds ?? 0} total`}             color="blue" />
            <MetricCard label="Completed"          value={m?.completed_shipments ?? 0} sub="shipments"                                  color="green" />
            <MetricCard label="Plan"               value={data?.user?.plan ?? 'Free'} sub={data?.user?.company_city ?? ''} />
            <MetricCard
              label="Status"
              value={(m?.risk_farmers ?? 0) > 0 ? 'Needs attention' : (m?.pending_checks ?? 0) > 0 ? 'In progress' : 'On track'}
              color={(m?.risk_farmers ?? 0) > 0 ? 'red' : (m?.pending_checks ?? 0) > 0 ? 'yellow' : 'green'}
            />
          </>
        )}
      </div>

      {/* Bottom two-column layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Recent shipments */}
        <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Recent shipments</h2>
            <a href="/shipments" className="text-xs text-green-700 hover:underline">View all →</a>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-12 animate-pulse rounded-lg bg-gray-100" />)}
            </div>
          ) : !data?.recent_shipments?.length ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm text-gray-400">No shipments yet</p>
              <a href="/shipments/new" className="mt-2 inline-block text-sm text-green-700 hover:underline">Create your first shipment →</a>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {data.recent_shipments.map(s => (
                <a
                  key={s.id}
                  href={`/shipments/${s.id}`}
                  className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition group"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate group-hover:text-green-800">{s.shipment_name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{s.farmer_count} farmers · {new Date(s.created_at).toLocaleDateString('en-IN')}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-3">
                    <StatusBadge status={s.risk_level} />
                    <StatusBadge status={s.status} />
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Pending satellite checks */}
        <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Pending satellite checks</h2>
            {(data?.pending_satellite?.length ?? 0) > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                {data?.pending_satellite.length} pending
              </span>
            )}
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />)}
            </div>
          ) : !data?.pending_satellite?.length ? (
            <div className="px-5 py-8 text-center">
              <p className="text-2xl mb-2">✅</p>
              <p className="text-sm text-gray-400">All satellite checks complete</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {data.pending_satellite.map(f => (
                <a
                  key={f.id}
                  href={`/shipments/${f.shipment_id}`}
                  className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{f.farmer_name}</p>
                    <p className="text-xs text-gray-400">{[f.village, f.district].filter(Boolean).join(', ')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!f.gps_verified && (
                      <span className="text-xs text-red-500">No GPS</span>
                    )}
                    <StatusBadge status={f.satellite_status} />
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Recent DDS */}
        {(loading || (data?.recent_dds?.length ?? 0) > 0) && (
          <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden lg:col-span-2">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">DDS submissions</h2>
              <a href="/dds" className="text-xs text-green-700 hover:underline">View all →</a>
            </div>
            {loading ? (
              <div className="p-5 space-y-3">
                {[1, 2].map(i => <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />)}
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {data!.recent_dds.map(d => (
                  <div key={d.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{d.reference_number}</p>
                      <p className="text-xs text-gray-400">{d.buyer_name} · {new Date(d.created_at).toLocaleDateString('en-IN')}</p>
                    </div>
                    <StatusBadge status={d.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}
