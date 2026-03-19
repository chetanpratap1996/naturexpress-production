'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)
  const [showReset, setShowReset] = useState(false)

  // If already logged in, redirect
  useEffect(() => {
    getSupabase().auth.getSession().then(({ data: { session } }) => {
      if (session) window.location.replace('/dashboard')
    })
  }, [])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password) { setError('Please enter your email and password'); return }
    setLoading(true); setError(null)
    try {
      const { error: e } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password })
      if (e) throw e
      window.location.replace('/dashboard')
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Login failed'
      setError(msg.includes('Invalid login') ? 'Incorrect email or password' : msg)
    } finally { setLoading(false) }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) { setError('Enter your email address first'); return }
    setLoading(true); setError(null)
    try {
      const { error: e } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset`,
      })
      if (e) throw e
      setResetSent(true)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Reset failed')
    } finally { setLoading(false) }
  }

  const inp = 'w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-green-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-500/20 transition-all'

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-950 via-green-900 to-emerald-800 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-3xl mb-4">
            🌿
          </div>
          <h1 className="text-2xl font-bold text-white">NatureXpress EUDR</h1>
          <p className="text-green-300 text-sm mt-1">Export compliance platform</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl bg-white shadow-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">
              {showReset ? 'Reset your password' : 'Sign in to your account'}
            </h2>
          </div>

          <div className="px-6 py-5">
            {error && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {resetSent ? (
              <div className="text-center py-4">
                <div className="text-3xl mb-3">📧</div>
                <p className="text-sm font-semibold text-gray-900">Check your email</p>
                <p className="text-sm text-gray-500 mt-1">
                  We sent a password reset link to <strong>{email}</strong>
                </p>
                <button onClick={() => { setResetSent(false); setShowReset(false) }}
                  className="mt-4 text-sm text-green-700 hover:underline">
                  Back to login
                </button>
              </div>
            ) : showReset ? (
              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Email address</label>
                  <input type="email" className={inp} placeholder="you@company.com"
                    value={email} onChange={e => setEmail(e.target.value)} autoFocus />
                </div>
                <button type="submit" disabled={loading}
                  className="w-full rounded-xl bg-green-900 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50 transition-all shadow-lg shadow-green-900/20">
                  {loading ? 'Sending…' : 'Send reset link'}
                </button>
                <button type="button" onClick={() => { setShowReset(false); setError(null) }}
                  className="w-full text-center text-sm text-gray-400 hover:text-gray-600">
                  ← Back to login
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Email address</label>
                  <input type="email" className={inp} placeholder="you@company.com"
                    value={email} onChange={e => setEmail(e.target.value)} autoFocus />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">Password</label>
                    <button type="button" onClick={() => { setShowReset(true); setError(null) }}
                      className="text-xs text-green-700 hover:underline">
                      Forgot password?
                    </button>
                  </div>
                  <input type="password" className={inp} placeholder="••••••••"
                    value={password} onChange={e => setPassword(e.target.value)} />
                </div>
                <button type="submit" disabled={loading}
                  className="w-full rounded-xl bg-green-900 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60 transition-all shadow-lg shadow-green-900/20 active:scale-[0.98]">
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Signing in…
                    </span>
                  ) : 'Sign in →'}
                </button>
              </form>
            )}
          </div>

          {!showReset && !resetSent && (
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 text-center">
              <p className="text-sm text-gray-500">
                Don&apos;t have an account?{' '}
                <a href="/signup" className="font-semibold text-green-700 hover:underline">Sign up free</a>
              </p>
            </div>
          )}
        </div>

        {/* EUDR badge */}
        <div className="mt-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs text-green-200">
            🛰️ EUDR compliant · Satellite verified · DDS ready
          </span>
        </div>
      </div>
    </div>
  )
}
