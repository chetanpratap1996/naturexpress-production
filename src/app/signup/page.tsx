'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export default function SignupPage() {
  const [form, setForm] = useState({ email: '', password: '', confirm: '', company_name: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    getSupabase().auth.getSession().then(({ data: { session } }) => {
      if (session) window.location.replace('/dashboard')
    })
  }, [])

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    if (!form.email.trim() || !form.password || !form.company_name.trim()) {
      setError('All fields are required'); return
    }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return }
    if (form.password !== form.confirm) { setError('Passwords do not match'); return }

    setLoading(true); setError(null)
    try {
      const supabase = getSupabase()

      const { data, error: signupErr } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: { company_name: form.company_name.trim() },
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      })
      if (signupErr) throw signupErr

      // Create user profile row
      if (data.user) {
        await supabase.from('users').upsert({
          id: data.user.id,
          email: form.email.trim(),
          company_name: form.company_name.trim(),
          plan: 'Free',
          onboarded: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }, { onConflict: 'id' })
      }

      // If no email confirmation required, redirect
      if (data.session) {
        window.location.replace('/dashboard')
      } else {
        setDone(true)
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Signup failed'
      setError(msg.includes('already registered') ? 'This email is already registered. Try logging in.' : msg)
    } finally { setLoading(false) }
  }

  const inp = 'w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-green-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-500/20 transition-all'

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-950 via-green-900 to-emerald-800 flex items-center justify-center p-4">
        <div className="max-w-sm w-full rounded-2xl bg-white shadow-2xl p-8 text-center">
          <div className="text-5xl mb-4">📧</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Check your email!</h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            We sent a confirmation link to <strong className="text-gray-900">{form.email}</strong>.
            Click the link to activate your account and start your EUDR compliance journey.
          </p>
          <a href="/login" className="mt-5 inline-block rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all">
            Back to login
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-950 via-green-900 to-emerald-800 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-3xl mb-4">
            🌿
          </div>
          <h1 className="text-2xl font-bold text-white">NatureXpress EUDR</h1>
          <p className="text-green-300 text-sm mt-1">Start your free account</p>
        </div>

        {/* Compliance deadline banner */}
        <div className="mb-5 rounded-xl bg-amber-500/20 border border-amber-400/30 px-4 py-3 text-center">
          <p className="text-amber-200 text-xs font-medium">
            ⚠️ EUDR enforcement starts Dec 30, 2025 — start compliance now
          </p>
        </div>

        <div className="rounded-2xl bg-white shadow-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Create your account</h2>
            <p className="text-xs text-gray-400 mt-0.5">Free plan · No credit card required</p>
          </div>

          <div className="px-6 py-5">
            {error && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Company name *</label>
                <input type="text" className={inp} placeholder="Coorg Coffee Exports Pvt. Ltd."
                  value={form.company_name} onChange={e => setForm(p => ({ ...p, company_name: e.target.value }))} autoFocus />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Email address *</label>
                <input type="email" className={inp} placeholder="you@company.com"
                  value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Password *</label>
                <input type="password" className={inp} placeholder="Min. 8 characters"
                  value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Confirm password *</label>
                <input type="password" className={inp} placeholder="Repeat password"
                  value={form.confirm} onChange={e => setForm(p => ({ ...p, confirm: e.target.value }))} />
              </div>

              <button type="submit" disabled={loading}
                className="w-full rounded-xl bg-green-900 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60 transition-all shadow-lg shadow-green-900/20 active:scale-[0.98]">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Creating account…
                  </span>
                ) : 'Create free account →'}
              </button>

              <p className="text-center text-xs text-gray-400 leading-relaxed">
                By signing up you agree to our{' '}
                <a href="/terms" className="text-green-700 hover:underline">Terms</a>
                {' '}and{' '}
                <a href="/privacy" className="text-green-700 hover:underline">Privacy Policy</a>
              </p>
            </form>
          </div>

          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 text-center">
            <p className="text-sm text-gray-500">
              Already have an account?{' '}
              <a href="/login" className="font-semibold text-green-700 hover:underline">Sign in</a>
            </p>
          </div>
        </div>

        {/* Free plan features */}
        <div className="mt-5 rounded-xl bg-white/10 px-4 py-3">
          <p className="text-xs text-green-300 font-semibold uppercase tracking-wide mb-2">Free plan includes:</p>
          <ul className="space-y-1">
            {['5 shipments', '20 farmers per shipment', 'Basic satellite checks', 'DDS XML generation'].map(f => (
              <li key={f} className="flex items-center gap-2 text-xs text-green-200">
                <span className="text-green-400">✓</span> {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
