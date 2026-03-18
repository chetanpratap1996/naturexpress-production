'use client'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

interface PortalContext {
  supplier_name: string | null
  farmer_name: string | null
  village: string | null
  district: string | null
  state: string | null
  allowed_fields: string[]
  expires_at: string
  already_submitted: boolean
}

function SupplierPortalContent() {
  const params = useSearchParams()
  const token = params.get('token')

  const [ctx, setCtx] = useState<PortalContext | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    gps_latitude: '',
    gps_longitude: '',
    land_area_hectares: '',
    certification: '',
    notes: '',
  })

  useEffect(() => {
    if (!token) { setError('Invalid link — no token provided.'); setLoading(false); return }

    fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/supplier-portal?token=${token}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) { setError(data.error); return }
        setCtx(data)
        if (data.already_submitted) setSubmitted(true)
      })
      .catch(() => setError('Failed to load portal. Please check your link and try again.'))
      .finally(() => setLoading(false))
  }, [token])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    setSaving(true)

    try {
      const payload: Record<string, unknown> = {}
      if (ctx?.allowed_fields.includes('gps_latitude') && form.gps_latitude)
        payload.gps_latitude = parseFloat(form.gps_latitude)
      if (ctx?.allowed_fields.includes('gps_longitude') && form.gps_longitude)
        payload.gps_longitude = parseFloat(form.gps_longitude)
      if (ctx?.allowed_fields.includes('land_area_hectares') && form.land_area_hectares)
        payload.land_area_hectares = parseFloat(form.land_area_hectares)
      if (ctx?.allowed_fields.includes('certification') && form.certification)
        payload.certification = form.certification
      if (ctx?.allowed_fields.includes('notes') && form.notes)
        payload.notes = form.notes

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/supplier-portal?token=${token}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setSubmitted(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-green-700 border-t-transparent" />
      </div>
    )
  }

  const inp = "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600"

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-10 px-4">
      {/* Header */}
      <div className="w-full max-w-md mb-6 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-green-900 px-4 py-1.5 text-sm font-medium text-white mb-4">
          NatureXpress EUDR
        </div>
        <h1 className="text-2xl font-semibold text-gray-900">Farm Data Submission</h1>
        <p className="text-sm text-gray-500 mt-1">
          Secure portal for EUDR compliance data collection
        </p>
      </div>

      <div className="w-full max-w-md">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
            <p className="text-2xl mb-2">⚠️</p>
            <p className="text-sm font-medium text-red-700">{error}</p>
            <p className="text-xs text-red-500 mt-2">Please contact your exporter for assistance.</p>
          </div>
        )}

        {submitted && !error && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-8 text-center">
            <p className="text-4xl mb-3">✅</p>
            <h2 className="text-lg font-semibold text-green-900">Data submitted successfully</h2>
            <p className="text-sm text-green-700 mt-2">
              Thank you! Your farm data has been received and verified by NatureXpress.
              Your exporter has been notified.
            </p>
          </div>
        )}

        {ctx && !submitted && !error && (
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-5 rounded-lg bg-gray-50 border border-gray-200 p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Farmer details</p>
              <p className="text-sm font-semibold text-gray-900">{ctx.farmer_name ?? 'Your farm'}</p>
              {(ctx.village || ctx.district) && (
                <p className="text-sm text-gray-500">{[ctx.village, ctx.district, ctx.state].filter(Boolean).join(', ')}</p>
              )}
              <p className="text-xs text-gray-400 mt-1">
                Link expires {new Date(ctx.expires_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Please fill in your farm data</p>

              {ctx.allowed_fields.includes('gps_latitude') && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">GPS Latitude *</label>
                    <input required className={inp} type="number" step="any" placeholder="12.4244"
                      value={form.gps_latitude} onChange={e => setForm(p => ({ ...p, gps_latitude: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">GPS Longitude *</label>
                    <input required className={inp} type="number" step="any" placeholder="75.7382"
                      value={form.gps_longitude} onChange={e => setForm(p => ({ ...p, gps_longitude: e.target.value }))} />
                  </div>
                </div>
              )}

              {ctx.allowed_fields.includes('land_area_hectares') && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Land area (hectares)</label>
                  <input className={inp} type="number" step="0.1" placeholder="2.5"
                    value={form.land_area_hectares} onChange={e => setForm(p => ({ ...p, land_area_hectares: e.target.value }))} />
                </div>
              )}

              {ctx.allowed_fields.includes('certification') && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Certification (if any)</label>
                  <input className={inp} placeholder="e.g. Rainforest Alliance, Organic"
                    value={form.certification} onChange={e => setForm(p => ({ ...p, certification: e.target.value }))} />
                </div>
              )}

              {ctx.allowed_fields.includes('notes') && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Additional notes</label>
                  <textarea className={inp} rows={3} placeholder="Any additional information about your farm…"
                    value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
                </div>
              )}

              <button type="submit" disabled={saving}
                className="w-full rounded-lg bg-green-900 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60 transition">
                {saving ? 'Submitting…' : 'Submit farm data'}
              </button>
            </form>

            <p className="text-center text-xs text-gray-400 mt-4">
              Your data is securely stored and used only for EUDR compliance purposes.
            </p>
          </div>
        )}
      </div>

      <p className="mt-8 text-xs text-gray-400">
        Powered by <span className="font-medium">NatureXpress EUDR</span> · EUDR Compliance Platform
      </p>
    </div>
  )
}

export default function SupplierPortalPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-green-700 border-t-transparent" /></div>}>
      <SupplierPortalContent />
    </Suspense>
  )
}
