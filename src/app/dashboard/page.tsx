'use client'
import { use, useEffect, useState, useCallback } from 'react'
import { createClient } from '@supabase/supabase-js'
import AIComplianceAdvisor from '@/components/ai-advisor/AIComplianceAdvisor'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

interface Farmer {
  id: string
  farmer_name: string
  village: string | null
  district: string | null
  state: string | null
  gps_latitude: number
  gps_longitude: number
  land_area_hectares: number
  gps_verified: boolean
  satellite_status: string
  satellite_checked_at: string | null
  deforestation_detected: boolean
  certification: string | null
  crop_type: string
}

interface Compliance {
  total: number
  compliant: number
  risk: number
  pending: number
  failed: number
  deforested: number
  gps_verified: number
  total_land_ha: number
}

interface ShipmentData {
  shipment: {
    id: string
    shipment_name: string
    product_type: string
    destination_country: string
    status: string
    payment_status: string
    farmer_count: number
    compliance_score: number | null
    risk_level: string | null
    pdf_url: string | null
    xml_url: string | null
    created_at: string
  }
  farmers: Farmer[]
  compliance: Compliance
}

function SatelliteStatusBadge({ status, deforested }: { status: string; deforested: boolean }) {
  if (deforested) return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
      🌲 Deforested
    </span>
  )
  const map: Record<string, string> = {
    compliant: 'bg-green-100 text-green-700',
    risk:      'bg-orange-100 text-orange-700',
    pending:   'bg-gray-100 text-gray-500',
    failed:    'bg-red-100 text-red-600',
  }
  const label: Record<string, string> = {
    compliant: '✓ Compliant',
    risk:      '⚠ At risk',
    pending:   '◷ Pending',
    failed:    '✕ Failed',
  }
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${map[status] ?? 'bg-gray-100 text-gray-500'}`}>
      {label[status] ?? status}
    </span>
  )
}

function ComplianceStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      <div className="text-xs text-gray-500 mt-0.5">{label}</div>
    </div>
  )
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
      const { data: result, error: rpcErr } = await getSupabase()
        .rpc('get_shipment_detail', { p_shipment_id: shipmentId })
      if (rpcErr) throw rpcErr
      setData(result as ShipmentData)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load shipment')
    } finally {
      setLoading(false)
    }
  }, [shipmentId])

  useEffect(() => { load() }, [load])

  // Real-time: refresh when satellite status changes
  useEffect(() => {
    if (!shipmentId) return
    const supabase = getSupabase()
    const channel = supabase
      .channel(`shipment-detail-${shipmentId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'shipment_farmers',
        filter: `shipment_id=eq.${shipmentId}`,
      }, () => load())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [shipmentId, load])

  if (loading) return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      {[1, 2, 3].map(i => (
        <div key={i} className="h-24 rounded-xl bg-gray-100 animate-pulse" />
      ))}
    </div>
  )

  if (error) return (
    <div className="p-6">
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error} — <button onClick={load} className="underline">Retry</button>
      </div>
    </div>
  )

  if (!data) return null

  const s = data.shipment
  const c = data.compliance
  const farmers = data.farmers ?? []
  const compliancePct = c.total > 0 ? Math.round((c.compliant / c.total) * 100) : 0

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <a href="/shipments" className="hover:text-gray-600">Shipments</a>
        <span>/</span>
        <span className="text-gray-700 font-medium truncate">{s.shipment_name}</span>
      </div>

      {/* Header card */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{s.shipment_name}</h1>
            <p className="text-sm text-gray-500 mt-1">
              {s.product_type} → {s.destination_country} · {s.farmer_count} farmers · {Number(c.total_land_ha).toFixed(1)} ha
            </p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                s.status === 'completed' ? 'bg-green-100 text-green-700' :
                s.status === 'processing' ? 'bg-blue-100 text-blue-700' :
                'bg-gray-100 text-gray-600'
              }`}>{s.status}</span>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                s.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
              }`}>{s.payment_status}</span>
              {s.risk_level && (
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  s.risk_level === 'Low' ? 'bg-green-100 text-green-700' :
                  s.risk_level === 'Medium' ? 'bg-amber-100 text-amber-700' :
                  'bg-red-100 text-red-700'
                }`}>{s.risk_level} risk</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {s.pdf_url && (
              <a href={s.pdf_url} target="_blank" rel="noopener noreferrer"
                className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 transition">
                📄 Certificate
              </a>
            )}
            {s.xml_url && (
              <a href={s.xml_url} target="_blank" rel="noopener noreferrer"
                className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 transition">
                📁 DDS XML
              </a>
            )}
            <a href={`/shipments/${shipmentId}/farmers/add`}
              className="rounded-lg bg-green-900 px-3 py-2 text-xs font-medium text-white hover:bg-green-800 transition">
              + Add farmer
            </a>
          </div>
        </div>

        {/* Compliance bar */}
        <div className="mt-4 pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-gray-600">Compliance progress</span>
            <span className={`text-sm font-bold ${
              compliancePct >= 80 ? 'text-green-700' :
              compliancePct >= 50 ? 'text-amber-600' : 'text-red-600'
            }`}>{compliancePct}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                compliancePct >= 80 ? 'bg-green-500' :
                compliancePct >= 50 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${compliancePct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Compliance stats row */}
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-7">
        <div className="col-span-4 sm:col-span-1 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <ComplianceStat label="Total" value={c.total} color="text-gray-900" />
        </div>
        <div className="rounded-xl border border-green-100 bg-green-50 p-4">
          <ComplianceStat label="Compliant" value={c.compliant} color="text-green-700" />
        </div>
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
          <ComplianceStat label="Pending" value={c.pending} color="text-amber-600" />
        </div>
        <div className="rounded-xl border border-red-100 bg-red-50 p-4">
          <ComplianceStat label="At risk" value={c.risk} color="text-red-600" />
        </div>
        <div className={`rounded-xl border p-4 ${c.deforested > 0 ? 'border-red-200 bg-red-50' : 'border-gray-100 bg-white'}`}>
          <ComplianceStat label="Deforested" value={c.deforested} color={c.deforested > 0 ? 'text-red-700' : 'text-gray-400'} />
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <ComplianceStat label="GPS verified" value={c.gps_verified} color="text-blue-700" />
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-700">{Number(c.total_land_ha).toFixed(1)}</div>
            <div className="text-xs text-gray-500 mt-0.5">Total ha</div>
          </div>
        </div>
      </div>

      {/* AI Compliance Advisor */}
      <AIComplianceAdvisor shipmentId={shipmentId} />

      {/* Farmers table */}
      <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">
            Farmers ({farmers.length})
          </h2>
          <div className="flex items-center gap-2">
            <a href={`/shipments/${shipmentId}/import`}
              className="text-xs text-green-700 border border-green-200 rounded-lg px-3 py-1.5 hover:bg-green-50 transition">
              ↑ Bulk import CSV
            </a>
          </div>
        </div>

        {farmers.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-3xl mb-2">🌱</p>
            <p className="text-sm text-gray-500 mb-3">No farmers added yet</p>
            <a href={`/shipments/${shipmentId}/farmers/add`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-green-900 px-4 py-2 text-sm font-medium text-white hover:bg-green-800">
              Add first farmer
            </a>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Farmer</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Location</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">GPS</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Area</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {farmers.map(f => (
                  <tr key={f.id} className={`hover:bg-gray-50 transition ${f.deforestation_detected ? 'bg-red-50/40' : ''}`}>
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900">{f.farmer_name}</p>
                      {f.certification && <p className="text-xs text-green-700 mt-0.5">{f.certification}</p>}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs font-mono">
                      {f.gps_verified
                        ? `${Number(f.gps_latitude).toFixed(4)}, ${Number(f.gps_longitude).toFixed(4)}`
                        : <span className="text-red-400">Not verified</span>}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600">
                      {f.land_area_hectares} ha
                    </td>
                    <td className="px-5 py-3 text-right">
                      <SatelliteStatusBadge status={f.satellite_status} deforested={f.deforestation_detected} />
                    </td>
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
