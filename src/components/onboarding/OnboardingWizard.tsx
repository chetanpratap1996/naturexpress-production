'use client'
import { useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'

const STEPS = [
  { id: 1, title: 'Company profile', icon: '🏢' },
  { id: 2, title: 'First farmer',    icon: '🌱' },
  { id: 3, title: 'Ready to go',    icon: '🛰️' },
]

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

interface Props {
  userId: string
  onComplete?: () => void
}

export default function OnboardingWizard({ userId, onComplete }: Props) {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shipmentId, setShipmentId] = useState<string | null>(null)

  const [company, setCompany] = useState({
    company_name: '', contact_person: '', company_phone: '',
    company_city: '', company_state: '', company_pincode: '', company_gstin: '',
  })

  const [farmer, setFarmer] = useState({
    farmer_name: '', village: '', district: '', state: '',
    gps_latitude: '', gps_longitude: '', land_area_hectares: '',
  })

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
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Save failed')
    } finally { setSaving(false) }
  }

  async function saveFarmer() {
    if (!farmer.farmer_name.trim()) { setError('Farmer name is required'); return }
    if (!farmer.gps_latitude || !farmer.gps_longitude) { setError('GPS coordinates are required'); return }
    const lat = parseFloat(farmer.gps_latitude)
    const lng = parseFloat(farmer.gps_longitude)
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) { setError('Invalid GPS coordinates'); return }

    setSaving(true); setError(null)
    try {
      const supabase = getSupabase()
      const { data: s, error: se } = await supabase.from('shipments').insert({
        user_id: userId,
        shipment_name: `${company.company_name || 'My'} — Shipment 1`,
        product_type: 'Coffee',
        destination_country: 'Germany',
        status: 'draft',
        payment_status: 'unpaid',
      }).select('id').single()
      if (se) throw se

      const { error: fe } = await supabase.from('shipment_farmers').insert({
        user_id: userId,
        shipment_id: s.id,
        farmer_name: farmer.farmer_name,
        village: farmer.village || null,
        district: farmer.district || null,
        state: farmer.state || null,
        gps_latitude: lat,
        gps_longitude: lng,
        land_area_hectares: parseFloat(farmer.land_area_hectares) || 1,
        satellite_status: 'pending',
        crop_type: 'Coffee',
      })
      if (fe) throw fe

      setShipmentId(s.id)
      setStep(3)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create shipment')
    } finally { setSaving(false) }
  }

  async function finish() {
    await getSupabase().from('users')
      .update({ onboarded: true, updated_at: new Date().toISOString() })
      .eq('id', userId)
    if (onComplete) {
      onComplete()
    } else {
      router.push(shipmentId ? `/shipments/${shipmentId}` : '/dashboard')
      router.refresh()
    }
  }

  const inp = 'w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600 disabled:opacity-50'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">

        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div
            className="h-full bg-green-600 transition-all duration-500"
            style={{ width: `${((step - 1) / (STEPS.length - 1)) * 100}%` }}
          />
        </div>

        {/* Step indicators */}
        <div className="flex items-center px-6 py-4 border-b border-gray-100">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center flex-1">
              <div className="flex items-center gap-1.5">
                <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-all ${
                  step > s.id  ? 'bg-green-600 text-white' :
                  step === s.id ? 'bg-green-900 text-white ring-2 ring-green-100' :
                  'bg-gray-100 text-gray-400'
                }`}>
                  {step > s.id ? '✓' : s.icon}
                </div>
                <span className={`hidden sm:block text-xs font-medium ${step === s.id ? 'text-gray-800' : 'text-gray-400'}`}>
                  {s.title}
                </span>
              </div>
              {i < STEPS.length - 1 && <div className="flex-1 h-px bg-gray-200 mx-2" />}
            </div>
          ))}
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Step 1 — Company */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Set up your company</h2>
                <p className="text-sm text-gray-500 mt-0.5">This appears on your DDS submissions.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Company name *</label>
                  <input className={inp} placeholder="Coorg Coffee Exports Pvt. Ltd."
                    value={company.company_name} onChange={e => setCompany(p => ({ ...p, company_name: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Contact person</label>
                  <input className={inp} placeholder="Rajesh Kumar"
                    value={company.contact_person} onChange={e => setCompany(p => ({ ...p, contact_person: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
                  <input className={inp} placeholder="+91 98765 43210"
                    value={company.company_phone} onChange={e => setCompany(p => ({ ...p, company_phone: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">City</label>
                  <input className={inp} placeholder="Madikeri"
                    value={company.company_city} onChange={e => setCompany(p => ({ ...p, company_city: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">State</label>
                  <input className={inp} placeholder="Karnataka"
                    value={company.company_state} onChange={e => setCompany(p => ({ ...p, company_state: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Pincode</label>
                  <input className={inp} placeholder="571201"
                    value={company.company_pincode} onChange={e => setCompany(p => ({ ...p, company_pincode: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">GSTIN (optional)</label>
                  <input className={inp} placeholder="29AABCC1234A1Z5"
                    value={company.company_gstin}
                    onChange={e => setCompany(p => ({ ...p, company_gstin: e.target.value.toUpperCase() }))} />
                </div>
              </div>
              <button onClick={saveCompany} disabled={saving}
                className="w-full rounded-lg bg-green-900 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60 transition">
                {saving ? 'Saving…' : 'Continue →'}
              </button>
              <button onClick={finish} className="w-full text-center text-xs text-gray-400 hover:text-gray-600">
                Skip for now
              </button>
            </div>
          )}

          {/* Step 2 — Farmer */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Add your first farmer</h2>
                <p className="text-sm text-gray-500 mt-0.5">EUDR requires GPS coordinates for every farm.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Farmer name *</label>
                  <input className={inp} placeholder="Suresh Ponnappa"
                    value={farmer.farmer_name} onChange={e => setFarmer(p => ({ ...p, farmer_name: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Village</label>
                  <input className={inp} placeholder="Siddapur"
                    value={farmer.village} onChange={e => setFarmer(p => ({ ...p, village: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">District</label>
                  <input className={inp} placeholder="Kodagu"
                    value={farmer.district} onChange={e => setFarmer(p => ({ ...p, district: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">GPS Latitude *</label>
                  <input className={inp} type="number" step="any" placeholder="12.4244"
                    value={farmer.gps_latitude} onChange={e => setFarmer(p => ({ ...p, gps_latitude: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">GPS Longitude *</label>
                  <input className={inp} type="number" step="any" placeholder="75.7382"
                    value={farmer.gps_longitude} onChange={e => setFarmer(p => ({ ...p, gps_longitude: e.target.value }))} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Land area (hectares)</label>
                  <input className={inp} type="number" step="0.1" placeholder="2.5"
                    value={farmer.land_area_hectares} onChange={e => setFarmer(p => ({ ...p, land_area_hectares: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)}
                  className="flex-1 rounded-lg border border-gray-200 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition">
                  ← Back
                </button>
                <button onClick={saveFarmer} disabled={saving}
                  className="flex-[2] rounded-lg bg-green-900 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60 transition">
                  {saving ? 'Creating…' : 'Create first shipment →'}
                </button>
              </div>
              <button onClick={finish} className="w-full text-center text-xs text-gray-400 hover:text-gray-600">
                Skip — I&apos;ll add farmers later
              </button>
            </div>
          )}

          {/* Step 3 — Done */}
          {step === 3 && (
            <div className="space-y-5 text-center">
              <div className="mx-auto h-16 w-16 rounded-2xl bg-green-50 flex items-center justify-center text-3xl">🛰️</div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Your first shipment is ready!</h2>
                <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                  We&apos;ve registered your first farmer and created a shipment.
                  Run the satellite check to verify their farm plot for EUDR compliance.
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-left">
                <p className="text-sm font-semibold text-amber-800 mb-2">Next steps:</p>
                <ol className="space-y-1.5 text-sm text-amber-700 list-decimal list-inside">
                  <li>Run satellite deforestation check on the farmer&apos;s plot</li>
                  <li>Add more farmers (bulk CSV import available)</li>
                  <li>Generate DDS XML and submit to EU TRACES NT</li>
                </ol>
              </div>
              <button onClick={finish}
                className="w-full rounded-lg bg-green-900 py-3 text-sm font-semibold text-white hover:bg-green-800 transition">
                Go to my shipment →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
