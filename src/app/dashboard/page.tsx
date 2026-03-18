'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@supabase/supabase-js'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

interface DashboardData {
  user: { id: string; email: string; company_name: string; plan: string; onboarded: boolean; company_city: string | null }
  metrics: { total_shipments: number; active_shipments: number; completed_shipments: number; total_farmers: number; compliant_farmers: number; risk_farmers: number; pending_checks: number; total_dds: number; submitted_dds: number; overall_compliance_pct: number | null }
  recent_shipments: Array<{ id: string; shipment_name: string; status: string; farmer_count: number; risk_level: string; created_at: string }>
  pending_satellite: Array<{ id: string; farmer_name: string; village: string; district: string; shipment_id: string; satellite_status: string; gps_verified: boolean }>
  recent_dds: Array<{ id: string; reference_number: string; buyer_name: string; status: string; created_at: string }>
}

const ONBOARDING_STEPS = [
  { id: 1, title: 'Company profile', icon: '🏢' },
  { id: 2, title: 'First farmer', icon: '🌱' },
  { id: 3, title: 'Ready to go', icon: '🛰️' },
]

function OnboardingWizard({ userId, onComplete }: { userId: string; onComplete: () => void }) {
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shipmentId, setShipmentId] = useState<string | null>(null)
  const [company, setCompany] = useState({ company_name: '', contact_person: '', company_phone: '', company_city: '', company_state: '', company_pincode: '', company_gstin: '' })
  const [farmer, setFarmer] = useState({ farmer_name: '', village: '', district: '', gps_latitude: '', gps_longitude: '', land_area_hectares: '' })
  const inp = 'w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600'

  async function saveCompany() {
    if (!company.company_name.trim()) { setError('Company name is required'); return }
    setSaving(true); setError(null)
    try {
      const { error: err } = await getSupabase().from('users').update({ ...company, company_gstin: company.company_gstin || null, updated_at: new Date().toISOString() }).eq('id', userId)
      if (err) throw err; setStep(2)
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Save failed') } finally { setSaving(false) }
  }

  async function saveFarmer() {
    if (!farmer.farmer_name.trim() || !farmer.gps_latitude || !farmer.gps_longitude) { setError('Farmer name and GPS are required'); return }
    const lat = parseFloat(farmer.gps_latitude), lng = parseFloat(farmer.gps_longitude)
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) { setError('Invalid GPS coordinates'); return }
    setSaving(true); setError(null)
    try {
      const sb = getSupabase()
      const { data: s, error: se } = await sb.from('shipments').insert({ user_id: userId, shipment_name: `${company.company_name || 'My'} — Shipment 1`, product_type: 'Coffee', destination_country: 'Germany', status: 'draft', payment_status: 'unpaid' }).select('id').single()
      if (se) throw se
      const { error: fe } = await sb.from('shipment_farmers').insert({ user_id: userId, shipment_id: s.id, farmer_name: farmer.farmer_name, village: farmer.village || null, district: farmer.district || null, gps_latitude: lat, gps_longitude: lng, land_area_hectares: parseFloat(farmer.land_area_hectares) || 1, satellite_status: 'pending', crop_type: 'Coffee' })
      if (fe) throw fe; setShipmentId(s.id); setStep(3)
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed') } finally { setSaving(false) }
  }

  async function finish() {
    await getSupabase().from('users').update({ onboarded: true, updated_at: new Date().toISOString() }).eq('id', userId)
    if (shipmentId) window.location.href = `/shipments/${shipmentId}`
    else onComplete()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="h-1 bg-gray-100"><div className="h-full bg-green-600 transition-all duration-500" style={{ width: `${((step - 1) / (ONBOARDING_STEPS.length - 1)) * 100}%` }} /></div>
        <div className="flex items-center px-6 py-4 border-b border-gray-100">
          {ONBOARDING_STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center flex-1">
              <div className="flex items-center gap-1.5">
                <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${step > s.id ? 'bg-green-600 text-white' : step === s.id ? 'bg-green-900 text-white ring-2 ring-green-100' : 'bg-gray-100 text-gray-400'}`}>{step > s.id ? '✓' : s.icon}</div>
                <span className={`hidden sm:block text-xs font-medium ${step === s.id ? 'text-gray-800' : 'text-gray-400'}`}>{s.title}</span>
              </div>
              {i < ONBOARDING_STEPS.length - 1 && <div className="flex-1 h-px bg-gray-200 mx-2" />}
            </div>
          ))}
        </div>
        <div className="p-6">
          {error && <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700">{error}</div>}
          {step === 1 && (
            <div className="space-y-4">
              <div><h2 className="text-lg font-semibold text-gray-900">Set up your company</h2><p className="text-sm text-gray-500 mt-0.5">This appears on your DDS submissions.</p></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2"><label className="block text-xs font-medium text-gray-600 mb-1">Company name *</label><input className={inp} placeholder="Coorg Coffee Exports Pvt. Ltd." value={company.company_name} onChange={e => setCompany(p => ({ ...p, company_name: e.target.value }))} /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Contact person</label><input className={inp} placeholder="Rajesh Kumar" value={company.contact_person} onChange={e => setCompany(p => ({ ...p, contact_person: e.target.value }))} /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Phone</label><input className={inp} placeholder="+91 98765 43210" value={company.company_phone} onChange={e => setCompany(p => ({ ...p, company_phone: e.target.value }))} /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">City</label><input className={inp} placeholder="Madikeri" value={company.company_city} onChange={e => setCompany(p => ({ ...p, company_city: e.target.value }))} /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">State</label><input className={inp} placeholder="Karnataka" value={company.company_state} onChange={e => setCompany(p => ({ ...p, company_state: e.target.value }))} /></div>
              </div>
              <button onClick={saveCompany} disabled={saving} className="w-full rounded-lg bg-green-900 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60 transition">{saving ? 'Saving…' : 'Continue →'}</button>
              <button onClick={onComplete} className="w-full text-center text-xs text-gray-400 hover:text-gray-600">Skip for now</button>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-4">
              <div><h2 className="text-lg font-semibold text-gray-900">Add your first farmer</h2><p className="text-sm text-gray-500 mt-0.5">EUDR requires GPS for every farm.</p></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2"><label className="block text-xs font-medium text-gray-600 mb-1">Farmer name *</label><input className={inp} placeholder="Suresh Ponnappa" value={farmer.farmer_name} onChange={e => setFarmer(p => ({ ...p, farmer_name: e.target.value }))} /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">Village</label><input className={inp} placeholder="Siddapur" value={farmer.village} onChange={e => setFarmer(p => ({ ...p, village: e.target.value }))} /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">District</label><input className={inp} placeholder="Kodagu" value={farmer.district} onChange={e => setFarmer(p => ({ ...p, district: e.target.value }))} /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">GPS Latitude *</label><input className={inp} type="number" step="any" placeholder="12.4244" value={farmer.gps_latitude} onChange={e => setFarmer(p => ({ ...p, gps_latitude: e.target.value }))} /></div>
                <div><label className="block text-xs font-medium text-gray-600 mb-1">GPS Longitude *</label><input className={inp} type="number" step="any" placeholder="75.7382" value={farmer.gps_longitude} onChange={e => setFarmer(p => ({ ...p, gps_longitude: e.target.value }))} /></div>
                <div className="col-span-2"><label className="block text-xs font-medium text-gray-600 mb-1">Land area (ha)</label><input className={inp} type="number" step="0.1" placeholder="2.5" value={farmer.land_area_hectares} onChange={e => setFarmer(p => ({ ...p, land_area_hectares: e.target.value }))} /></div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="flex-1 rounded-lg border border-gray-200 py-2.5 text-sm text-gray-600 hover:bg-gray-50">← Back</button>
                <button onClick={saveFarmer} disabled={saving} className="flex-[2] rounded-lg bg-green-900 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60">{saving ? 'Creating…' : 'Create shipment →'}</button>
              </div>
              <button onClick={onComplete} className="w-full text-center text-xs text-gray-400 hover:text-gray-600">Skip</button>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-5 text-center">
              <div className="mx-auto h-16 w-16 rounded-2xl bg-green-50 flex items-center justify-center text-3xl">🛰️</div>
              <div><h2 className="text-lg font-semibold text-gray-900">Your first shipment is ready!</h2><p className="text-sm text-gray-500 mt-1">Run the satellite check to verify for EUDR compliance.</p></div>
              <button onClick={finish} className="w-full rounded-lg bg-green-900 py-3 text-sm font-semibold text-white hover:bg-green-800">Go to my shipment →</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function MetricCard({ label, value, sub, color = 'default' }: { label: string; value: string | number; sub?: string; color?: 'default'|'green'|'red'|'yellow'|'blue' }) {
  const cls = { default: 'text-gray-900', green: 'text-green-700', red: 'text-red-600', yellow: 'text-amber-600', blue: 'text-blue-700' }[color]
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-semibold ${cls}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

function Badge({ status }: { status: string }) {
  const map: Record<string, string> = { draft: 'bg-gray-100 text-gray-600', processing: 'bg-blue-100 text-blue-700', completed: 'bg-green-100 text-green-700', Low: 'bg-green-100 text-green-700', Medium: 'bg-amber-100 text-amber-700', High: 'bg-red-100 text-red-700', Pending: 'bg-gray-100 text-gray-600', Submitted: 'bg-green-100 text-green-700', Draft: 'bg-gray-100 text-gray-600', pending: 'bg-gray-100 text-gray-500', compliant: 'bg-green-100 text-green-700', risk: 'bg-orange-100 text-orange-700' }
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${map[status] ?? 'bg-gray-100 text-gray-600'}`}>{status}</span>
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const supabase = getSupabase()
      // Get session first so auth.uid() works in the RPC, AND pass user_id
      // explicitly as a fallback for cases where session restores after the call
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setError('Please log in to view your dashboard')
        setLoading(false)
        return
      }
      const { data: r, error: e } = await supabase.rpc('get_dashboard_data', {
        p_user_id: session.user.id
      })
      if (e) throw e
      const d = r as DashboardData; setData(d)
      if (d?.user?.onboarded === false) setShowOnboarding(true)
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to load') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    const sb = getSupabase()
    const ch = sb.channel('dash-rt').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'shipment_farmers' }, () => load()).subscribe()
    return () => { sb.removeChannel(ch) }
  }, [load])

  if (error) return <div className="p-6"><div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error} — <button onClick={load} className="underline">Retry</button></div></div>

  const m = data?.metrics
  const pct = m?.overall_compliance_pct ?? null

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {showOnboarding && data?.user && <OnboardingWizard userId={data.user.id} onComplete={() => { setShowOnboarding(false); load() }} />}

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{loading ? <span className="inline-block h-7 w-48 animate-pulse rounded bg-gray-200" /> : `Welcome back${data?.user?.company_name ? ', ' + data.user.company_name : ''}`}</h1>
          <p className="text-sm text-gray-500 mt-1">{loading ? '' : `${data?.user?.plan ?? 'Free'} plan · EUDR Dashboard`}</p>
        </div>
        <a href="/shipments/new" className="rounded-lg bg-green-900 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 transition">+ New shipment</a>
      </div>

      {(loading || pct !== null) && (
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Overall compliance</span>
            {!loading && pct !== null && <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${pct >= 80 ? 'bg-green-100 text-green-700' : pct >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-600'}`}>{pct >= 80 ? 'On track' : pct >= 50 ? 'Needs attention' : 'At risk'}</span>}
          </div>
          {loading ? <div className="h-2 w-full rounded-full bg-gray-100 animate-pulse" /> : pct !== null ? (
            <div className="flex items-center gap-3">
              <div className="flex-1 h-2.5 rounded-full bg-gray-100 overflow-hidden"><div className={`h-full rounded-full transition-all duration-700 ${pct >= 80 ? 'bg-green-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${pct}%` }} /></div>
              <span className={`text-sm font-bold ${pct >= 80 ? 'text-green-700' : pct >= 50 ? 'text-amber-700' : 'text-red-600'}`}>{pct}%</span>
            </div>
          ) : <p className="text-sm text-gray-400">No satellite checks run yet</p>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {loading ? Array.from({ length: 8 }).map((_, i) => <div key={i} className="rounded-xl border border-gray-100 bg-white p-4 animate-pulse"><div className="h-3 w-24 bg-gray-100 rounded mb-3" /><div className="h-7 w-16 bg-gray-200 rounded" /></div>) : (
          <>
            <MetricCard label="Total shipments"    value={m?.total_shipments ?? 0}      sub={`${m?.active_shipments ?? 0} active`} />
            <MetricCard label="Farmers"            value={m?.total_farmers ?? 0}        sub={`${m?.compliant_farmers ?? 0} compliant`} color="green" />
            <MetricCard label="Pending checks"     value={m?.pending_checks ?? 0}       sub="awaiting satellite" color={(m?.pending_checks ?? 0) > 0 ? 'yellow' : 'default'} />
            <MetricCard label="At-risk farmers"    value={m?.risk_farmers ?? 0}         sub="deforestation detected" color={(m?.risk_farmers ?? 0) > 0 ? 'red' : 'default'} />
            <MetricCard label="DDS submitted"      value={m?.submitted_dds ?? 0}        sub={`of ${m?.total_dds ?? 0} total`} color="blue" />
            <MetricCard label="Completed"          value={m?.completed_shipments ?? 0}  sub="shipments" color="green" />
            <MetricCard label="Plan"               value={data?.user?.plan ?? 'Free'}   sub={data?.user?.company_city ?? ''} />
            <MetricCard label="Status"             value={(m?.risk_farmers ?? 0) > 0 ? 'Needs attention' : (m?.pending_checks ?? 0) > 0 ? 'In progress' : 'On track'} color={(m?.risk_farmers ?? 0) > 0 ? 'red' : (m?.pending_checks ?? 0) > 0 ? 'yellow' : 'green'} />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Recent shipments</h2>
            <a href="/shipments" className="text-xs text-green-700 hover:underline">View all →</a>
          </div>
          {loading ? <div className="p-5 space-y-3">{[1,2,3].map(i => <div key={i} className="h-12 animate-pulse rounded-lg bg-gray-100" />)}</div> :
            !data?.recent_shipments?.length ? <div className="px-5 py-8 text-center"><p className="text-sm text-gray-400">No shipments yet</p><a href="/shipments/new" className="mt-2 inline-block text-sm text-green-700 hover:underline">Create your first →</a></div> : (
              <div className="divide-y divide-gray-50">
                {data.recent_shipments.map(s => (
                  <a key={s.id} href={`/shipments/${s.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition group">
                    <div className="flex-1 min-w-0"><p className="text-sm font-medium text-gray-900 truncate group-hover:text-green-800">{s.shipment_name}</p><p className="text-xs text-gray-400 mt-0.5">{s.farmer_count} farmers · {new Date(s.created_at).toLocaleDateString('en-IN')}</p></div>
                    <div className="flex items-center gap-2 ml-3"><Badge status={s.risk_level} /><Badge status={s.status} /></div>
                  </a>
                ))}
              </div>
            )}
        </div>

        <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Pending satellite checks</h2>
            {(data?.pending_satellite?.length ?? 0) > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">{data?.pending_satellite.length} pending</span>}
          </div>
          {loading ? <div className="p-5 space-y-3">{[1,2,3].map(i => <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />)}</div> :
            !data?.pending_satellite?.length ? <div className="px-5 py-8 text-center"><p className="text-2xl mb-2">✅</p><p className="text-sm text-gray-400">All checks complete</p></div> : (
              <div className="divide-y divide-gray-50">
                {data.pending_satellite.map(f => (
                  <a key={f.id} href={`/shipments/${f.shipment_id}`} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition">
                    <div className="flex-1 min-w-0"><p className="text-sm font-medium text-gray-900 truncate">{f.farmer_name}</p><p className="text-xs text-gray-400">{[f.village, f.district].filter(Boolean).join(', ')}</p></div>
                    <div className="flex items-center gap-2">{!f.gps_verified && <span className="text-xs text-red-500">No GPS</span>}<Badge status={f.satellite_status} /></div>
                  </a>
                ))}
              </div>
            )}
        </div>

        {(loading || (data?.recent_dds?.length ?? 0) > 0) && (
          <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden lg:col-span-2">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100"><h2 className="text-sm font-semibold text-gray-900">DDS submissions</h2><a href="/dds" className="text-xs text-green-700 hover:underline">View all →</a></div>
            {loading ? <div className="p-5 space-y-3">{[1,2].map(i => <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />)}</div> : (
              <div className="divide-y divide-gray-50">
                {data!.recent_dds.map(d => (
                  <div key={d.id} className="flex items-center justify-between px-5 py-3">
                    <div><p className="text-sm font-medium text-gray-900">{d.reference_number}</p><p className="text-xs text-gray-400">{d.buyer_name} · {new Date(d.created_at).toLocaleDateString('en-IN')}</p></div>
                    <Badge status={d.status} />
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
