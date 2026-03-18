'use client'
import { useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'

interface ActionItem {
  priority: 'Critical' | 'High' | 'Medium' | 'Low'
  title: string
  detail: string
  deadline: string
}

interface AdvisorResult {
  headline: string
  compliance_score: number
  risk_level: 'Low' | 'Medium' | 'High' | 'Critical'
  summary: string
  action_items: ActionItem[]
  ready_to_file_dds: boolean
  blocking_issues: string[]
  positive_signals: string[]
}

const PRIORITY_CONFIG: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  Critical: { bg: 'bg-red-50',    text: 'text-red-700',    border: 'border-red-200',    dot: 'bg-red-500'    },
  High:     { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500' },
  Medium:   { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', dot: 'bg-yellow-500' },
  Low:      { bg: 'bg-blue-50',   text: 'text-blue-700',   border: 'border-blue-200',   dot: 'bg-blue-500'   },
}

const RISK_BADGE: Record<string, string> = {
  Low:      'bg-green-100 text-green-800',
  Medium:   'bg-yellow-100 text-yellow-800',
  High:     'bg-orange-100 text-orange-800',
  Critical: 'bg-red-100 text-red-800',
}

function getSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export default function AIComplianceAdvisor({ shipmentId }: { shipmentId: string }) {
  const [result, setResult] = useState<AdvisorResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function runAdvisor() {
    setLoading(true)
    setError(null)
    try {
      const supabase = getSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Not authenticated')

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ai-compliance-advisor`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ shipment_id: shipmentId }),
        }
      )

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Unknown error' }))
        throw new Error(err.error ?? 'AI advisor request failed')
      }

      const data = await res.json()
      setResult(data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (!result && !loading && !error) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50 p-5">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-green-900 text-white font-bold text-lg">
            ✦
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-gray-900">AI Compliance Advisor</h3>
            <p className="mt-1 text-sm text-gray-500 leading-relaxed">
              Get an instant analysis of this shipment&apos;s EUDR compliance status with prioritised
              action items, blocking issues, and DDS readiness assessment.
            </p>
            <button
              onClick={runAdvisor}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-green-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-green-800 active:scale-95"
            >
              Analyse now →
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-green-900 border-t-transparent" />
          <span className="text-sm font-medium text-gray-700">Analysing compliance data…</span>
        </div>
        <div className="space-y-2.5">
          {[75, 55, 65, 45, 70].map((w, i) => (
            <div key={i} className="h-3 animate-pulse rounded-full bg-gray-100" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <p className="text-sm font-medium text-red-700">{error}</p>
        <button onClick={runAdvisor} className="mt-2 text-sm text-red-600 underline hover:text-red-800">
          Try again
        </button>
      </div>
    )
  }

  if (!result) return null

  const scoreColor = result.compliance_score >= 80 ? 'text-green-700' :
                     result.compliance_score >= 50 ? 'text-yellow-700' : 'text-red-700'

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${RISK_BADGE[result.risk_level] ?? 'bg-gray-100 text-gray-700'}`}>
              {result.risk_level} risk
            </span>
            {result.ready_to_file_dds && (
              <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                ✓ Ready for DDS
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-gray-900 leading-snug">{result.headline}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <div className={`text-3xl font-bold ${scoreColor}`}>{result.compliance_score}%</div>
          <div className="text-xs text-gray-400 mt-0.5">compliant</div>
        </div>
      </div>

      <p className="text-sm text-gray-600 leading-relaxed border-t border-gray-100 pt-4">
        {result.summary}
      </p>

      {result.blocking_issues.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-700 mb-2">
            Blocking DDS filing ({result.blocking_issues.length})
          </p>
          <ul className="space-y-1">
            {result.blocking_issues.map((issue, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-red-700">
                <span className="mt-0.5 text-xs flex-shrink-0">✕</span>
                <span>{issue}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.action_items.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">
            Action items
          </p>
          <div className="space-y-2.5">
            {result.action_items.map((item, i) => {
              const cfg = PRIORITY_CONFIG[item.priority] ?? PRIORITY_CONFIG.Low
              return (
                <div key={i} className={`rounded-lg border p-3.5 ${cfg.bg} ${cfg.border}`}>
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full flex-shrink-0 mt-0.5 ${cfg.dot}`} />
                      <span className={`text-xs font-semibold ${cfg.text}`}>{item.priority}</span>
                      <span className="text-sm font-medium text-gray-900">{item.title}</span>
                    </div>
                    <span className={`text-xs flex-shrink-0 ${cfg.text} opacity-70`}>{item.deadline}</span>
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
          <p className="text-xs font-semibold uppercase tracking-wide text-green-700 mb-2">
            What&apos;s working
          </p>
          <ul className="space-y-1">
            {result.positive_signals.map((signal, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-green-700">
                <span className="mt-0.5 text-xs flex-shrink-0">✓</span>
                <span>{signal}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        onClick={runAdvisor}
        className="text-xs text-gray-400 hover:text-gray-600 transition"
      >
        ↺ Refresh analysis
      </button>
    </div>
  )
}
