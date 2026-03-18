'use client'
import { use, useEffect, useState, useCallback } from 'react'
import { createClient } from '@supabase/supabase-js'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

interface Farmer {
  id: string; farmer_name: string; village: string | null; district: string | null; state: string | null
  gps_latitude: number; gps_longitude: number; land_area_hectares: number
  gps_verified: boolean; satellite_status: string; deforestation_detected: boolean; certification: string | null
}
interface Compliance { total: number; compliant: number; risk: number; pending: number; failed: number; deforested: number; gps_verified: number; total_land_ha: number }
interface ShipmentData {
  shipment: { id: string; shipment_name: string; product_type: string; destination_country: string; status: string; payment_status: string; farmer_count: number; compliance_score: number | null; risk_level: string | null; pdf_url: string | null; xml_url: string | null; created_at: string }
  farmers: Farmer[]
  compliance: Compliance
}

// ─── AI Compliance Advisor (inlined) ─────────────────────────────────────────

interface ActionItem { priority: 'Critical'|'High'|'Medium'|'Low'; title: string; detail: string; deadline: string }
interface AdvisorResult { headline: string; compliance_score: number; risk_level: string; summary: string; action_items: ActionItem[]; ready_to_file_dds: boolean; blocking_issues: string[]; positive_signals: string[] }

const PRIORITY_CFG: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  Critical: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-500' },
  High:     { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500' },
  Medium:   { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', dot: 'bg-yellow-500' },
  Low:      { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500' },
}
const RISK_BADGE: Record<string, string> = { Low: 'bg-green-100 text-green-800', Medium: 'bg-yellow-100 text-yellow-800', High: 'bg-orange-100 text-orange-800', Critical: 'bg-red-100 text-red-800' }

function AIAdvisor({ shipmentId }: { shipmentId: string }) {
  const [result, setResult] = useState<AdvisorResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run() {
    setLoading(true); setError(null)
    try {
      const { data: { session } } = await getSupabase().auth.getSession()
      if (!session) throw new Error('Not authenticated')
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ai-compliance-advisor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ shipment_id: shipmentId }),
      })
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error ?? 'Failed') }
      setResult(await res.json())
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Something went wrong') }
    finally { setLoading(false) }
  }

  if (!result && !loading && !error) return (
    <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50 p-5">
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-green-900 text-white font-bold text-lg">✦</div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-gray-900">AI Compliance Advisor</h3>
          <p className="mt-1 text-sm text-gray-500">Get an instant EUDR compliance analysis with prioritised action items and DDS readiness assessment.</p>
          <button onClick={run} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-green-900 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 active:scale-95 transition">Analyse now →</button>
        </div>
      </div>
    </div>
  )

  if (loading) return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center gap-3 mb-4"><div className="h-5 w-5 animate-spin rounded-full border-2 border-green-900 border-t-transparent" /><span className="text-sm font-medium text-gray-700">Analysing compliance data…</span></div>
      <div className="space-y-2.5">{[75,55,65,45,70].map((w,i) => <div key={i} className="h-3 animate-pulse rounded-full bg-gray-100" style={{ width:`${w}%` }} />)}</div>
    </div>
  )

  if (error) return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-5">
      <p className="text-sm font-medium text-red-700">{error}</p>
      <button onClick={run} className="mt-2 text-sm text-red-600 underline">Try again</button>
    </div>
  )

  if (!result) return null
  const sc = result.compliance_score
  const scoreColor = sc >= 80 ? 'text-green-700' : sc >= 50 ? 'text-yellow-700' : 'text-red-700'

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${RISK_BADGE[result.risk_level] ?? 'bg-gray-100 text-gray-700'}`}>{result.risk_level} risk</span>
            {result.ready_to_file_dds && <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">✓ Ready for DDS</span>}
          </div>
          <p className="text-sm font-semibold text-gray-900">{result.headline}</p>
        </div>
        <div className="text-right flex-shrink-0"><div className={`text-3xl font-bold ${scoreColor}`}>{sc}%</div><div className="text-xs text-gray-400">compliant</div></div>
      </div>
      <p className="text-sm text-gray-600 leading-relaxed border-t border-gray-100 pt-4">{result.summary}</p>
      {result.blocking_issues.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-700 mb-2">Blocking DDS filing ({result.blocking_issues.length})</p>
          <ul className="space-y-1">{result.blocking_issues.map((i, k) => <li key={k} className="flex items-start gap-2 text-sm text-red-700"><span className="mt-0.5 text-xs">✕</span><span>{i}</span></li>)}</ul>
        </div>
      )}
      {result.action_items.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">Action items</p>
          <div className="space-y-2.5">
            {result.action_items.map((item, i) => {
              const cfg = PRIORITY_CFG[item.priority] ?? PRIORITY_CFG.Low
              return (
                <div key={i} className={`rounded-lg border p-3.5 ${cfg.bg} ${cfg.border}`}>
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${cfg.dot}`} /><span className={`text-xs font-semibold ${cfg.text}`}>{item.priority}</span><span className="text-sm font-medium text-gray-900">{item.title}</span></div>
                    <span className={`text-xs ${cfg.text} opacity-70`}>{item.deadline}</span>
                  </div>
                  <p className="text-sm text-gray-600 ml-4">{item.detail}</p>
                </div>
              )
            })}
          </div>
        </div>
      )}
      {result.positive_signals.length > 0 && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-green-700 mb-2">What&apos;s working</p>
          <ul className="space-y-1">{result.positive_signals.map((s, i) => <li key={i} className="flex items-start gap-2 text-sm text-green-700"><span>✓</span><span>{s}</span></li>)}</ul>
        </div>
      )}
      <button onClick={run} className="text-xs text-gray-400 hover:text-gray-600">↺ Refresh</button>
    </div>
  )
}

// ─── Shipment Detail Page ─────────────────────────────────────────────────────

function SatBadge({ status, deforested }: { status: string; deforested: boolean }) {
  if (deforested) return <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">🌲 Deforested</span>
  const map: Record<string, string> = { compliant: 'bg-green-100 text-green-700', risk: 'bg-orange-100 text-orange-700', pending: 'bg-gray-100 text-gray-500', failed: 'bg-red-100 text-red-600' }
  const label: Record<string, string> = { compliant: '✓ Compliant', risk: '⚠ At risk', pending: '◷ Pending', failed: '✕ Failed' }
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${map[status] ?? 'bg-gray-100 text-gray-500'}`}>{label[status] ?? status}</span>
}

export default function ShipmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: shipmentId } = use(params)
  const [data, setData] = useState<ShipmentData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!shipmentId) return
    setLoading(true)
    try {
      const { data: r, error: e } = await getSupabase().rpc('get_shipment_detail', { p_shipment_id: shipmentId })
      if (e) throw e; setData(r as ShipmentData)
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to load') }
    finally { setLoading(false) }
  }, [shipmentId])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (!shipmentId) return
    const sb = getSupabase()
    const ch = sb.channel(`shipment-${shipmentId}`).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'shipment_farmers', filter: `shipment_id=eq.${shipmentId}` }, () => load()).subscribe()
    return () => { sb.removeChannel(ch) }
  }, [shipmentId, load])

  if (loading) return <div className="p-6 max-w-5xl mx-auto space-y-4">{[1,2,3].map(i => <div key={i} className="h-24 rounded-xl bg-gray-100 animate-pulse" />)}</div>
  if (error) return <div className="p-6"><div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error} — <button onClick={load} className="underline">Retry</button></div></div>
  if (!data) return null

  const s = data.shipment, c = data.compliance
  const farmers = data.farmers ?? []
  const pct = c.total > 0 ? Math.round((c.compliant / c.total) * 100) : 0

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <a href="/shipments" className="hover:text-gray-600">Shipments</a><span>/</span>
        <span className="text-gray-700 font-medium truncate">{s.shipment_name}</span>
      </div>

      {/* Header */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{s.shipment_name}</h1>
            <p className="text-sm text-gray-500 mt-1">{s.product_type} → {s.destination_country} · {s.farmer_count} farmers · {Number(c.total_land_ha).toFixed(1)} ha</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {[s.status, s.payment_status, s.risk_level].filter(Boolean).map((v, i) => (
                <span key={i} className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  v === 'completed' || v === 'paid' || v === 'Low' ? 'bg-green-100 text-green-700' :
                  v === 'processing' ? 'bg-blue-100 text-blue-700' :
                  v === 'Medium' ? 'bg-amber-100 text-amber-700' :
                  v === 'High' || v === 'Critical' ? 'bg-red-100 text-red-700' :
                  'bg-gray-100 text-gray-600'
                }`}>{v}</span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {s.pdf_url && <a href={s.pdf_url} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50">📄 Certificate</a>}
            {s.xml_url && <a href={s.xml_url} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50">📁 DDS XML</a>}
            <a href={`/shipments/${shipmentId}/farmers/add`} className="rounded-lg bg-green-900 px-3 py-2 text-xs font-medium text-white hover:bg-green-800">+ Add farmer</a>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-gray-600">Compliance progress</span>
            <span className={`text-sm font-bold ${pct >= 80 ? 'text-green-700' : pct >= 50 ? 'text-amber-600' : 'text-red-600'}`}>{pct}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-700 ${pct >= 80 ? 'bg-green-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-7">
        {[
          { label: 'Total', value: c.total, color: 'text-gray-900', bg: 'bg-white border-gray-100' },
          { label: 'Compliant', value: c.compliant, color: 'text-green-700', bg: 'bg-green-50 border-green-100' },
          { label: 'Pending', value: c.pending, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-100' },
          { label: 'At risk', value: c.risk, color: 'text-red-600', bg: 'bg-red-50 border-red-100' },
          { label: 'Deforested', value: c.deforested, color: c.deforested > 0 ? 'text-red-700' : 'text-gray-400', bg: c.deforested > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-gray-100' },
          { label: 'GPS verified', value: c.gps_verified, color: 'text-blue-700', bg: 'bg-white border-gray-100' },
          { label: 'Total ha', value: Number(c.total_land_ha).toFixed(1), color: 'text-gray-700', bg: 'bg-white border-gray-100' },
        ].map((stat, i) => (
          <div key={i} className={`rounded-xl border p-4 text-center ${stat.bg}`}>
            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* AI Advisor */}
      <AIAdvisor shipmentId={shipmentId} />

      {/* Farmers table */}
      <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">Farmers ({farmers.length})</h2>
          <a href={`/shipments/${shipmentId}/import`} className="text-xs text-green-700 border border-green-200 rounded-lg px-3 py-1.5 hover:bg-green-50">↑ Bulk import CSV</a>
        </div>
        {farmers.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-3xl mb-2">🌱</p>
            <p className="text-sm text-gray-500 mb-3">No farmers added yet</p>
            <a href={`/shipments/${shipmentId}/farmers/add`} className="inline-flex items-center rounded-lg bg-green-900 px-4 py-2 text-sm font-medium text-white hover:bg-green-800">Add first farmer</a>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {['Farmer', 'Location', 'GPS', 'Area', 'Status'].map(h => (
                    <th key={h} className={`px-${h === 'Farmer' ? '5' : '4'} py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide text-${h === 'Area' || h === 'Status' ? 'right' : 'left'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {farmers.map(f => (
                  <tr key={f.id} className={`hover:bg-gray-50 transition ${f.deforestation_detected ? 'bg-red-50/40' : ''}`}>
                    <td className="px-5 py-3"><p className="font-medium text-gray-900">{f.farmer_name}</p>{f.certification && <p className="text-xs text-green-700 mt-0.5">{f.certification}</p>}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs font-mono">{f.gps_verified ? `${Number(f.gps_latitude).toFixed(4)}, ${Number(f.gps_longitude).toFixed(4)}` : <span className="text-red-400">Not verified</span>}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{f.land_area_hectares} ha</td>
                    <td className="px-5 py-3 text-right"><SatBadge status={f.satellite_status} deforested={f.deforestation_detected} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
