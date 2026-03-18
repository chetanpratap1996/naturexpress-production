'use client'
import { useState } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter } from 'next/navigation'

const STEPS = [
  { id: 1, title: 'Company profile',   icon: '🏢', desc: 'Set up your exporter details' },
  { id: 2, title: 'Add first farmer',  icon: '🌱', desc: 'Register a farm with GPS' },
  { id: 3, title: 'Create shipment',   icon: '📦', desc: 'Start your first EUDR shipment' },
  { id: 4, title: 'You\'re all set!',  icon: '✅', desc: 'Begin compliance checks' },
]

interface CompanyForm {
  company_name: string
  contact_person: string
  company_phone: string
  company_address: string
  company_city: string
  company_state: string
  company_pincode: string
  company_gstin: string
}

interface FarmerForm {
  farmer_name: string
  village: string
  district: string
  state: string
  gps_latitude: string
  gps_longitude: string
  land_area_hectares: string
}

export default function OnboardingWizard({ userId }: { userId: string }) {
  const supabase = createClientComponentClient()
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdShipmentId, setCreatedShipmentId] = useState<string | null>(null)

  const [company, setCompany] = useState<CompanyForm>({
    company_name: '', contact_person: '', company_phone: '',
    company_address: '', company_city: '', company_state: '',
    company_pincode: '', company_gstin: '',
  })

  const [farmer, setFarmer] = useState<FarmerForm>({
    farmer_name: '', village: '', district: '', state: '',
    gps_latitude: '', gps_longitude: '', land_area_hectares: '',
  })

  async function saveCompany() {
    if (!company.company_name.trim()) { setError('Company name is required'); return }
    setSaving(true); setError(null)
    try {
      const { error: err } = await supabase
        .from('users')
        .update({
          company_name: company.company_name,
          contact_person: company.contact_person,
          company_phone: company.company_phone,
          company_address: company.company_address,
          company_city: company.company_city,
          company_state: company.company_state,
          company_pincode: company.company_pincode,
          company_gstin: company.company_gstin || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)
      if (err) throw err
      setStep(2)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally { setSaving(false) }
  }

  async function saveFarmerAndShipment() {
    if (!farmer.farmer_name.trim()) { setError('Farmer name is required'); return }
    if (!farmer.gps_latitude || !farmer.gps_longitude) { setError('GPS coordinates are required'); return }
    setSaving(true); setError(null)
    try {
      // Create a first shipment
      const { data: shipment, error: shipErr } = await supabase
        .from('shipments')
        .insert({
          user_id: userId,
          shipment_name: `${company.company_name || 'My'} - First Shipment`,
          product_type: 'Coffee',
          destination_country: 'Germany',
          status: 'draft',
          payment_status: 'unpaid',
        })
        .select('id')
        .single()
      if (shipErr) throw shipErr

      // Add the farmer to the shipment
      const { error: farmerErr } = await supabase
        .from('shipment_farmers')
        .insert({
          user_id: userId,
          shipment_id: shipment.id,
          farmer_name: farmer.farmer_name,
          village: farmer.village,
          district: farmer.district,
          state: farmer.state,
          gps_latitude: parseFloat(farmer.gps_latitude),
          gps_longitude: parseFloat(farmer.gps_longitude),
          land_area_hectares: parseFloat(farmer.land_area_hectares) || 1,
          satellite_status: 'pending',
          crop_type: 'Coffee',
        })
      if (farmerErr) throw farmerErr

      setCreatedShipmentId(shipment.id)
      setStep(3)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally { setSaving(false) }
  }

  async function completeOnboarding() {
    setSaving(true)
    try {
      await supabase
        .from('users')
        .update({ onboarded: true, updated_at: new Date().toISOString() })
        .eq('id', userId)
      setStep(4)
    } catch { /* non-fatal */ } finally { setSaving(false) }
  }

  function goToDashboard() {
    router.push(createdShipmentId ? `/shipments/${createdShipmentId}` : '/dashboard')
  }

  const inp = "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden">
        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div
            className="h-full bg-green-600 transition-all duration-500"
            style={{ width: `${((step - 1) / (STEPS.length - 1)) * 100}%` }}
          />
        </div>

        {/* Step indicators */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          {STEPS.map((s) => (
            <div key={s.id} className="flex items-center gap-1.5">
              <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-all ${
                step > s.id ? 'bg-green-600 text-white' :
                step === s.id ? 'bg-green-900 text-white ring-2 ring-green-200' :
                'bg-gray-100 text-gray-400'
              }`}>
                {step > s.id ? '✓' : s.id}
              </div>
              <span className={`hidden sm:block text-xs font-medium ${step === s.id ? 'text-gray-900' : 'text-gray-400'}`}>
                {s.title}
              </span>
            </div>
          ))}
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Step 1: Company profile */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Set up your company profile</h2>
                <p className="text-sm text-gray-500 mt-1">This appears on your DDS submissions and compliance certificates.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Company name *</label>
                  <input className={inp} placeholder="Coorg Coffee Exports Pvt. Ltd." value={company.company_name}
                    onChange={e => setCompany(p => ({ ...p, company_name: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Contact person</label>
                  <input className={inp} placeholder="Rajesh Kumar" value={company.contact_person}
                    onChange={e => setCompany(p => ({ ...p, contact_person: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
                  <input className={inp} placeholder="+91 98765 43210" value={company.company_phone}
                    onChange={e => setCompany(p => ({ ...p, company_phone: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">City</label>
                  <input className={inp} placeholder="Madikeri" value={company.company_city}
                    onChange={e => setCompany(p => ({ ...p, company_city: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">State</label>
                  <input className={inp} placeholder="Karnataka" value={company.company_state}
                    onChange={e => setCompany(p => ({ ...p, company_state: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Pincode</label>
                  <input className={inp} placeholder="571201" value={company.company_pincode}
                    onChange={e => setCompany(p => ({ ...p, company_pincode: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">GSTIN (optional)</label>
                  <input className={inp} placeholder="29AABCC1234A1Z5" value={company.company_gstin}
                    onChange={e => setCompany(p => ({ ...p, company_gstin: e.target.value.toUpperCase() }))} />
                </div>
              </div>
              <button onClick={saveCompany} disabled={saving}
                className="w-full rounded-lg bg-green-900 py-2.5 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-60 transition">
                {saving ? 'Saving…' : 'Continue →'}
              </button>
            </div>
          )}

          {/* Step 2: First farmer */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Add your first farmer</h2>
                <p className="text-sm text-gray-500 mt-1">EUDR requires GPS coordinates for every farm plot. You can add more later.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Farmer name *</label>
                  <input className={inp} placeholder="Suresh Ponnappa" value={farmer.farmer_name}
                    onChange={e => setFarmer(p => ({ ...p, farmer_name: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Village</label>
                  <input className={inp} placeholder="Siddapur" value={farmer.village}
                    onChange={e => setFarmer(p => ({ ...p, village: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">District</label>
                  <input className={inp} placeholder="Kodagu" value={farmer.district}
                    onChange={e => setFarmer(p => ({ ...p, district: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">GPS Latitude *</label>
                  <input className={inp} placeholder="12.4244" type="number" step="any" value={farmer.gps_latitude}
                    onChange={e => setFarmer(p => ({ ...p, gps_latitude: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">GPS Longitude *</label>
                  <input className={inp} placeholder="75.7382" type="number" step="any" value={farmer.gps_longitude}
                    onChange={e => setFarmer(p => ({ ...p, gps_longitude: e.target.value }))} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Land area (hectares)</label>
                  <input className={inp} placeholder="2.5" type="number" step="0.1" value={farmer.land_area_hectares}
                    onChange={e => setFarmer(p => ({ ...p, land_area_hectares: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="flex-1 rounded-lg border border-gray-200 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition">
                  ← Back
                </button>
                <button onClick={saveFarmerAndShipment} disabled={saving}
                  className="flex-[2] rounded-lg bg-green-900 py-2.5 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-60 transition">
                  {saving ? 'Creating shipment…' : 'Create first shipment →'}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Confirm & run satellite check */}
          {step === 3 && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-50 text-3xl">🛰️</div>
              <h2 className="text-lg font-semibold text-gray-900">Your first shipment is ready</h2>
              <p className="text-sm text-gray-500">
                We've created your shipment and registered your first farmer.
                The next step is to run the satellite deforestation check — this verifies the farm plot
                against EU EUDR deforestation data.
              </p>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-left">
                <p className="text-sm font-medium text-amber-800">What happens next:</p>
                <ol className="mt-2 space-y-1.5 text-sm text-amber-700 list-decimal list-inside">
                  <li>Run satellite check on your farmer's plot</li>
                  <li>Add more farmers to the shipment (bulk import available)</li>
                  <li>Generate your DDS XML for EU submission</li>
                </ol>
              </div>
              <button onClick={completeOnboarding} disabled={saving}
                className="w-full rounded-lg bg-green-900 py-2.5 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-60 transition">
                {saving ? 'Finishing…' : 'Go to my shipment →'}
              </button>
            </div>
          )}

          {/* Step 4: Done */}
          {step === 4 && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100 text-3xl">🎉</div>
              <h2 className="text-lg font-semibold text-gray-900">You're all set!</h2>
              <p className="text-sm text-gray-500">
                Your NatureXpress EUDR account is configured. Head to your dashboard to run
                satellite checks and generate your first Due Diligence Statement.
              </p>
              <button onClick={goToDashboard}
                className="w-full rounded-lg bg-green-900 py-2.5 text-sm font-medium text-white hover:bg-green-800 transition">
                Open dashboard →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
