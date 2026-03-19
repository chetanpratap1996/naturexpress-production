'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@supabase/supabase-js'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface DashboardData {
  user: {
    id: string
    email: string
    company_name: string
    plan: string
    onboarded: boolean
    company_city: string | null
    company_state: string | null
    logo_url: string | null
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
    compliance_score: number | null
    risk_level: string | null
    created_at: string
  }>
  pending_satellite: Array<{
    id: string
    farmer_name: string
    village: string | null
    district: string | null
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

// ─── Onboarding Wizard ────────────────────────────────────────────────────────

function OnboardingWizard({ userId, onComplete }: { userId: string; onComplete: () => void }) {
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shipmentId, setShipmentId] = useState<string | null>(null)
  const [company, setCompany] = useState({
    company_name: '', contact_person: '', company_phone: '',
    company_city: '', company_state: '', company_pincode: '', company_gstin: '',
  })
  const [farmer, setFarmer] = useState({
    farmer_name: '', village: '', district: '',
    gps_latitude: '', gps_longitude: '', land_area_hectares: '',
  })

  // Skip: mark as onboarded and close
  async function handleSkip() {
    setSaving(true)
    try {
      await getSupabase()
        .from('users')
        .update({ onboarded: true, updated_at: new Date().toISOString() })
        .eq('id', userId)
    } catch (_) { /* non-critical */ }
    finally { setSaving(false) }
    onComplete()
  }

  async function saveCompany() {
    if (!company.company_name.trim()) { setError('Company name is required'); return }
    setSaving(true); setError(null)
    try {
      const { error: err } = await getSupabase().from('users').update({
        ...company,
        company_gstin: company.company_gstin || null,
        updated_at: new Date().toISOString(),
      }).eq('id', userId)
      if (err) throw err
      setStep(2)
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Save failed') }
    finally { setSaving(false) }
  }

  async function saveFarmer() {
    if (!farmer.farmer_name.trim() || !farmer.gps_latitude || !farmer.gps_longitude) {
      setError('Farmer name and GPS coordinates are required'); return
    }
    const lat = parseFloat(farmer.gps_latitude), lng = parseFloat(farmer.gps_longitude)
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setError('Invalid GPS coordinates'); return
    }
    setSaving(true); setError(null)
    try {
      const sb = getSupabase()
      const { data: s, error: se } = await sb.from('shipments').insert({
        user_id: userId,
        shipment_name: `${company.company_name || 'My'} — Shipment 1`,
        product_type: 'Coffee', destination_country: 'Germany',
        status: 'draft', payment_status: 'unpaid',
      }).select('id').single()
      if (se) throw se
      const { error: fe } = await sb.from('shipment_farmers').insert({
        user_id: userId, shipment_id: s.id,
        farmer_name: farmer.farmer_name,
        village: farmer.village || null, district: farmer.district || null,
        gps_latitude: lat, gps_longitude: lng,
        land_area_hectares: parseFloat(farmer.land_area_hectares) || 1,
        satellite_status: 'pending', crop_type: 'Coffee',
      })
      if (fe) throw fe
      setShipmentId(s.id)
      setStep(3)
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed') }
    finally { setSaving(false) }
  }

  async function finish() {
    await getSupabase().from('users')
      .update({ onboarded: true, updated_at: new Date().toISOString() })
      .eq('id', userId)
    if (shipmentId) window.location.href = `/shipments/${shipmentId}`
    else onComplete()
  }

  const inp = 'w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-green-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-500/20 transition-all'
  const steps = [
    { id: 1, label: 'Company', icon: '🏢' },
    { id: 2, label: 'Farmer', icon: '🌱' },
    { id: 3, label: 'Done', icon: '✓' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)' }}>
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden">

        {/* Top bar */}
        <div className="flex items-center justify-between px-6 pt-5 pb-0">
          <div className="flex items-center gap-3">
            {steps.map((s, i) => (
              <div key={s.id} className="flex items-center gap-2">
                <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-all ${
                  step > s.id ? 'bg-green-600 text-white' :
                  step === s.id ? 'bg-green-900 text-white shadow-md shadow-green-900/30' :
                  'bg-gray-100 text-gray-400'
                }`}>
                  {step > s.id ? '✓' : s.icon}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${step === s.id ? 'text-gray-700' : 'text-gray-400'}`}>{s.label}</span>
                {i < steps.length - 1 && (
                  <div className={`h-px w-8 mx-1 transition-all ${step > s.id ? 'bg-green-500' : 'bg-gray-200'}`} />
                )}
              </div>
            ))}
          </div>
          <button
            onClick={handleSkip}
            disabled={saving}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-all disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Skip setup'}
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Progress bar */}
        <div className="mt-4 h-0.5 bg-gray-100 mx-6 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full transition-all duration-500"
            style={{ width: `${((step - 1) / 2) * 100}%` }} />
        </div>

        <div className="px-6 py-5">
          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 border border-red-100 px-4 py-3">
              <span className="text-red-500 text-sm mt-0.5">⚠</span>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Step 1 */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Set up your company</h2>
                <p className="text-sm text-gray-500 mt-1">This information appears on your DDS submissions and certificates.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Company name *</label>
                  <input className={inp} placeholder="e.g. Coorg Coffee Exports Pvt. Ltd."
                    value={company.company_name} onChange={e => setCompany(p => ({ ...p, company_name: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Contact person</label>
                  <input className={inp} placeholder="Full name"
                    value={company.contact_person} onChange={e => setCompany(p => ({ ...p, contact_person: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Phone</label>
                  <input className={inp} placeholder="+91 98765 43210"
                    value={company.company_phone} onChange={e => setCompany(p => ({ ...p, company_phone: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">City</label>
                  <input className={inp} placeholder="Madikeri"
                    value={company.company_city} onChange={e => setCompany(p => ({ ...p, company_city: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">State</label>
                  <input className={inp} placeholder="Karnataka"
                    value={company.company_state} onChange={e => setCompany(p => ({ ...p, company_state: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Pincode</label>
                  <input className={inp} placeholder="571201"
                    value={company.company_pincode} onChange={e => setCompany(p => ({ ...p, company_pincode: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">GSTIN (optional)</label>
                  <input className={inp} placeholder="29AABCC1234A1Z5"
                    value={company.company_gstin} onChange={e => setCompany(p => ({ ...p, company_gstin: e.target.value.toUpperCase() }))} />
                </div>
              </div>
              <button onClick={saveCompany} disabled={saving}
                className="w-full rounded-xl bg-green-900 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50 transition-all active:scale-[0.99] shadow-lg shadow-green-900/20">
                {saving ? 'Saving…' : 'Save & continue →'}
              </button>
            </div>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Add your first farmer</h2>
                <p className="text-sm text-gray-500 mt-1">EUDR requires GPS coordinates for every farm plot. This creates your first shipment.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Farmer name *</label>
                  <input className={inp} placeholder="e.g. Suresh Ponnappa"
                    value={farmer.farmer_name} onChange={e => setFarmer(p => ({ ...p, farmer_name: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Village</label>
                  <input className={inp} placeholder="Siddapur"
                    value={farmer.village} onChange={e => setFarmer(p => ({ ...p, village: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">District</label>
                  <input className={inp} placeholder="Kodagu"
                    value={farmer.district} onChange={e => setFarmer(p => ({ ...p, district: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">GPS Latitude *</label>
                  <input className={inp} type="number" step="any" placeholder="12.4244"
                    value={farmer.gps_latitude} onChange={e => setFarmer(p => ({ ...p, gps_latitude: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">GPS Longitude *</label>
                  <input className={inp} type="number" step="any" placeholder="75.7382"
                    value={farmer.gps_longitude} onChange={e => setFarmer(p => ({ ...p, gps_longitude: e.target.value }))} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Land area (hectares)</label>
                  <input className={inp} type="number" step="0.1" placeholder="2.5"
                    value={farmer.land_area_hectares} onChange={e => setFarmer(p => ({ ...p, land_area_hectares: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)}
                  className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all">
                  ← Back
                </button>
                <button onClick={saveFarmer} disabled={saving}
                  className="flex-[2] rounded-xl bg-green-900 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50 transition-all shadow-lg shadow-green-900/20">
                  {saving ? 'Creating…' : 'Create first shipment →'}
                </button>
              </div>
            </div>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <div className="space-y-5 text-center py-2">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 text-4xl shadow-xl shadow-green-500/30">
                🛰️
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">You&apos;re all set!</h2>
                <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">
                  Your first shipment and farmer have been created. Run the satellite deforestation check to begin EUDR compliance verification.
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-left">
                <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-2">What&apos;s next</p>
                <ol className="space-y-1.5 text-sm text-amber-800">
                  <li className="flex items-start gap-2"><span className="font-bold">1.</span> Run satellite deforestation check on the farm plot</li>
                  <li className="flex items-start gap-2"><span className="font-bold">2.</span> Add more farmers via bulk CSV import</li>
                  <li className="flex items-start gap-2"><span className="font-bold">3.</span> Generate DDS XML and submit to EU TRACES NT</li>
                </ol>
              </div>
              <button onClick={finish}
                className="w-full rounded-xl bg-green-900 py-3 text-sm font-semibold text-white hover:bg-green-800 transition-all shadow-lg shadow-green-900/20">
                Go to my shipment →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Dashboard Components ─────────────────────────────────────────────────────

function MetricCard({
  label, value, sub, icon, color = 'gray',
}: {
  label: string; value: string | number; sub?: string; icon: string
  color?: 'gray' | 'green' | 'red' | 'amber' | 'blue'
}) {
  const colors = {
    gray:  { bg: 'bg-white',       text: 'text-gray-900',  icon: 'bg-gray-100',        border: 'border-gray-100' },
    green: { bg: 'bg-white',       text: 'text-green-700', icon: 'bg-green-50',         border: 'border-green-100' },
    red:   { bg: 'bg-white',       text: 'text-red-600',   icon: 'bg-red-50',           border: 'border-red-100' },
    amber: { bg: 'bg-white',       text: 'text-amber-600', icon: 'bg-amber-50',         border: 'border-amber-100' },
    blue:  { bg: 'bg-white',       text: 'text-blue-700',  icon: 'bg-blue-50',          border: 'border-blue-100' },
  }
  const c = colors[color]
  return (
    <div className={`rounded-2xl border ${c.border} ${c.bg} p-4 shadow-sm hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between mb-3">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg ${c.icon}`}>{icon}</span>
      </div>
      <p className={`text-2xl font-bold ${c.text}`}>{value}</p>
      <p className="text-xs font-medium text-gray-500 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-xl bg-gray-100 ${className}`} />
}

function RiskBadge({ level }: { level: string | null }) {
  if (!level) return null
  const map: Record<string, string> = {
    Low: 'bg-green-100 text-green-700 border-green-200',
    Medium: 'bg-amber-100 text-amber-700 border-amber-200',
    High: 'bg-red-100 text-red-700 border-red-200',
    Critical: 'bg-red-200 text-red-800 border-red-300',
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${map[level] ?? 'bg-gray-100 text-gray-600 border-gray-200'}`}>
      {level}
    </span>
  )
}

function StatusDot({ status }: { status: string }) {
  const map: Record<string, string> = {
    draft: 'bg-gray-400',
    processing: 'bg-blue-500',
    completed: 'bg-green-500',
  }
  return <span className={`inline-block h-2 w-2 rounded-full ${map[status] ?? 'bg-gray-400'}`} />
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const supabase = getSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        window.location.href = '/login'
        return
      }
      const { data: r, error: e } = await supabase.rpc('get_dashboard_data', {
        p_user_id: session.user.id,
      })
      if (e) throw e
      const d = r as DashboardData
      setData(d)
      // Only show onboarding if explicitly not onboarded
      if (d?.user?.onboarded === false) setShowOnboarding(true)
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to load') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  // Real-time satellite updates
  useEffect(() => {
    const sb = getSupabase()
    const ch = sb.channel('dash-rt')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'shipment_farmers' }, () => load())
      .subscribe()
    return () => { sb.removeChannel(ch) }
  }, [load])

  const m = data?.metrics
  const pct = m?.overall_compliance_pct ?? null
  const companyName = data?.user?.company_name ?? ''
  const plan = data?.user?.plan ?? 'Free'

  if (error) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-red-200 bg-white p-6 shadow-sm text-center">
        <div className="text-4xl mb-3">⚠️</div>
        <h2 className="text-lg font-semibold text-gray-900 mb-1">Dashboard error</h2>
        <p className="text-sm text-gray-500 mb-4">{error}</p>
        <button onClick={load} className="rounded-xl bg-green-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 transition-all">
          Try again
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50/50">
      {showOnboarding && data?.user && (
        <OnboardingWizard
          userId={data.user.id}
          onComplete={() => { setShowOnboarding(false); load() }}
        />
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            {loading ? (
              <>
                <Skeleton className="h-8 w-64 mb-2" />
                <Skeleton className="h-4 w-40" />
              </>
            ) : (
              <>
                <h1 className="text-2xl font-bold text-gray-900">
                  {companyName ? `${companyName}` : 'Dashboard'}
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`inline-block h-2 w-2 rounded-full ${plan === 'Free' ? 'bg-gray-400' : 'bg-green-500'}`} />
                    {plan} plan · EUDR Compliance
                  </span>
                </p>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <a href="/shipments/new"
              className="inline-flex items-center gap-2 rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-green-900/20 hover:bg-green-800 transition-all active:scale-[0.98]">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              New shipment
            </a>
          </div>
        </div>

        {/* Compliance overview bar */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Overall EUDR compliance</h2>
              <p className="text-xs text-gray-400 mt-0.5">Across all shipments and farmers</p>
            </div>
            {!loading && pct !== null && (
              <div className={`rounded-xl px-3 py-1.5 text-sm font-semibold ${
                pct >= 80 ? 'bg-green-50 text-green-700' :
                pct >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600'
              }`}>
                {pct >= 80 ? '✓ On track' : pct >= 50 ? '⚠ Needs attention' : '✕ At risk'}
              </div>
            )}
          </div>
          {loading ? (
            <Skeleton className="h-3 w-full" />
          ) : pct !== null ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <div className="flex-1 h-3 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${
                      pct >= 80 ? 'bg-gradient-to-r from-green-500 to-emerald-400' :
                      pct >= 50 ? 'bg-gradient-to-r from-amber-500 to-amber-400' :
                      'bg-gradient-to-r from-red-500 to-red-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className={`text-base font-bold tabular-nums w-12 text-right ${
                  pct >= 80 ? 'text-green-700' : pct >= 50 ? 'text-amber-700' : 'text-red-600'
                }`}>{pct}%</span>
              </div>
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>{m?.compliant_farmers ?? 0} farmers compliant</span>
                <span>{m?.total_farmers ?? 0} total</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 py-2">
              <div className="flex-1 h-3 rounded-full bg-gray-100" />
              <span className="text-sm text-gray-400">No checks run yet</span>
            </div>
          )}
        </div>

        {/* Metrics grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28" />)
          ) : (
            <>
              <MetricCard icon="📦" label="Total shipments"   value={m?.total_shipments ?? 0}      sub={`${m?.active_shipments ?? 0} active`} />
              <MetricCard icon="🌱" label="Farmers"           value={m?.total_farmers ?? 0}        sub={`${m?.compliant_farmers ?? 0} compliant`} color="green" />
              <MetricCard icon="🛰️" label="Pending checks"    value={m?.pending_checks ?? 0}       sub="awaiting satellite" color={(m?.pending_checks ?? 0) > 0 ? 'amber' : 'gray'} />
              <MetricCard icon="⚠️" label="At-risk farmers"   value={m?.risk_farmers ?? 0}         sub="deforestation flag" color={(m?.risk_farmers ?? 0) > 0 ? 'red' : 'gray'} />
              <MetricCard icon="✅" label="DDS submitted"     value={m?.submitted_dds ?? 0}        sub={`of ${m?.total_dds ?? 0} total`} color="blue" />
              <MetricCard icon="🏁" label="Completed"         value={m?.completed_shipments ?? 0}  sub="shipments" color="green" />
              <MetricCard icon="💳" label="Plan"              value={plan}                          sub={[data?.user?.company_city, data?.user?.company_state].filter(Boolean).join(', ') || 'India'} />
              <MetricCard
                icon={pct === null ? '⬜' : pct >= 80 ? '🟢' : pct >= 50 ? '🟡' : '🔴'}
                label="Status"
                value={(m?.risk_farmers ?? 0) > 0 ? 'At risk' : (m?.pending_checks ?? 0) > 0 ? 'Pending' : 'On track'}
                color={(m?.risk_farmers ?? 0) > 0 ? 'red' : (m?.pending_checks ?? 0) > 0 ? 'amber' : 'green'}
              />
            </>
          )}
        </div>

        {/* Two column */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

          {/* Recent shipments */}
          <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
              <h2 className="text-sm font-semibold text-gray-900">Recent shipments</h2>
              <a href="/shipments" className="text-xs font-medium text-green-700 hover:text-green-900 transition-colors">View all →</a>
            </div>
            {loading ? (
              <div className="p-5 space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-14" />)}</div>
            ) : !data?.recent_shipments?.length ? (
              <div className="px-5 py-10 text-center">
                <div className="text-4xl mb-3">📦</div>
                <p className="text-sm font-medium text-gray-700">No shipments yet</p>
                <p className="text-xs text-gray-400 mt-1 mb-4">Create your first EUDR shipment to get started</p>
                <a href="/shipments/new"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-green-900 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 transition-all">
                  + Create shipment
                </a>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {data.recent_shipments.map(s => (
                  <a key={s.id} href={`/shipments/${s.id}`}
                    className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50/70 transition-colors group">
                    <div className="flex items-center gap-3 min-w-0">
                      <StatusDot status={s.status} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate group-hover:text-green-800">{s.shipment_name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{s.farmer_count} farmers · {new Date(s.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                      <RiskBadge level={s.risk_level} />
                      <svg className="w-4 h-4 text-gray-300 group-hover:text-green-600 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Pending satellite checks */}
          <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
              <h2 className="text-sm font-semibold text-gray-900">Pending satellite checks</h2>
              {(data?.pending_satellite?.length ?? 0) > 0 && (
                <span className="inline-flex items-center rounded-full bg-amber-100 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                  {data?.pending_satellite.length} pending
                </span>
              )}
            </div>
            {loading ? (
              <div className="p-5 space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-12" />)}</div>
            ) : !data?.pending_satellite?.length ? (
              <div className="px-5 py-10 text-center">
                <div className="text-4xl mb-3">✅</div>
                <p className="text-sm font-medium text-gray-700">All checks complete</p>
                <p className="text-xs text-gray-400 mt-1">No farmers are awaiting satellite verification</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {data.pending_satellite.map(f => (
                  <a key={f.id} href={`/shipments/${f.shipment_id}`}
                    className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50/70 transition-colors group">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{f.farmer_name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{[f.village, f.district].filter(Boolean).join(', ') || 'Location not set'}</p>
                    </div>
                    <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                      {!f.gps_verified && (
                        <span className="text-xs font-medium text-red-500">No GPS</span>
                      )}
                      <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">◷ pending</span>
                      <svg className="w-4 h-4 text-gray-300 group-hover:text-green-600 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* DDS submissions */}
          {(loading || (data?.recent_dds?.length ?? 0) > 0) && (
            <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden lg:col-span-2">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
                <h2 className="text-sm font-semibold text-gray-900">Recent DDS submissions</h2>
                <a href="/dds" className="text-xs font-medium text-green-700 hover:text-green-900 transition-colors">View all →</a>
              </div>
              {loading ? (
                <div className="p-5 space-y-3">{[1, 2].map(i => <Skeleton key={i} className="h-12" />)}</div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {data!.recent_dds.map(d => (
                    <div key={d.id} className="flex items-center justify-between px-5 py-3.5">
                      <div>
                        <p className="text-sm font-semibold text-gray-900 font-mono">{d.reference_number}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{d.buyer_name} · {new Date(d.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                      </div>
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        d.status === 'Submitted' ? 'bg-green-50 border-green-200 text-green-700' :
                        'bg-gray-50 border-gray-200 text-gray-600'
                      }`}>{d.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Quick actions */}
          <div className={`rounded-2xl border border-gray-100 bg-white shadow-sm p-5 ${(data?.recent_dds?.length ?? 0) > 0 ? '' : 'lg:col-span-2'}`}>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Quick actions</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { href: '/shipments/new',     icon: '📦', label: 'New shipment' },
                { href: '/farmers',           icon: '🌱', label: 'Add farmers' },
                { href: '/dds/new',           icon: '📋', label: 'File DDS' },
                { href: '/settings',          icon: '⚙️', label: 'Settings' },
              ].map(a => (
                <a key={a.href} href={a.href}
                  className="flex flex-col items-center gap-2 rounded-xl border border-gray-100 p-3 hover:bg-green-50 hover:border-green-200 transition-all group text-center">
                  <span className="text-2xl">{a.icon}</span>
                  <span className="text-xs font-medium text-gray-600 group-hover:text-green-800">{a.label}</span>
                </a>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
