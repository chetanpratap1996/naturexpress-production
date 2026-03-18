'use client'
import { useState } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'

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

const PRIORITY_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  Critical: { bg: 'bg-red-50',    text: 'text-red-700',    border: 'border-red-200' },
  High:     { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  Medium:   { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
  Low:      { bg: 'bg-blue-50',   text: 'text-blue-700',   border: 'border-blue-200' },
}

const RISK_BADGE: Record<string, string> = {
  Low:      'bg-green-100 text-green-800',
  Medium:   'bg-yellow-100 text-yellow-800',
  High:     'bg-orange-100 text-orange-800',
  Critical: 'bg-red-100 text-red-800',
}

export default function AIComplianceAdvisor({ shipmentId }: { shipmentId: string }) {
  const supabase = createClientComponentClient()
  const [result, setResult] = useState<AdvisorResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function runAdvisor() {
    setLoading(true)
    setError(null)
    try {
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
        const err = await res.json()
        throw new Error(err.error ?? 'AI advisor failed')
      }

      const data = await res.json()
      setResult(data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (!result && !loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-green-50 to-emerald-50 p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-green-900 text-white text-xl">
            ✦
          </div>
          <div className="flex-1">
            <h3 className="text-base font-semibold text-gray-900">AI Compliance Advisor</h3>
            <p className="mt-1 text-sm text-gray-500">
              Get an instant AI-powered analysis of this shipment's EUDR compliance status,
              with prioritised action items and DDS readiness assessment.
            </p>
            <button
              onClick={runAdvisor}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-green-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-green-800 active:scale-95"
            >
              <span>Analyse compliance</span>
              <span>→</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-green-900 border-t-transparent" />
          <span className="text-sm text-gray-600">Analysing your shipment data…</span>
        </div>
        <div className="mt-4 space-y-2">
          {[80, 60, 70, 50].map((w, i) => (
            <div key={i} className={`h-3 animate-pulse rounded bg-gray-100`} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <p className="text-sm font-medium text-red-700">Analysis failed: {error}</p>
        <button
          onClick={runAdvisor}
          className="mt-3 text-sm text-red-600 underline hover:text-red-800"
        >
          Try again
        </button>
      </div>
    )
  }

  if (!result) return null

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-semibold text-gray-900">AI Compliance Analysis</h3>
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${RISK_BADGE[result.risk_level] ?? 'bg-gray-100 text-gray-700'}`}>
              {result.risk_level} risk
            </span>
            {result.ready_to_file_dds && (
              <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                ✓ Ready to file DDS
              </span>
            )}
          </div>
          <p className="mt-1 text-sm font-medium text-gray-700">{result.headline}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="text-3xl font-semibold text-gray-900">{result.compliance_score}%</div>
          <div className="text-xs text-gray-400">compliance</div>
        </div>
      </div>

      {/* Summary */}
      <p className="text-sm text-gray-600 leading-relaxed border-t border-gray-100 pt-4">{result.summary}</p>

      {/* Blocking issues */}
      {result.blocking_issues.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-700 mb-2">Blocking DDS filing</p>
          <ul className="space-y-1">
            {result.blocking_issues.map((issue, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-red-700">
                <span className="mt-0.5 flex-shrink-0">✕</span>
                <span>{issue}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Action items */}
      {result.action_items.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">Action items</p>
          <div className="space-y-3">
            {result.action_items.map((item, i) => {
              const style = PRIORITY_STYLES[item.priority] ?? PRIORITY_STYLES.Low
              return (
                <div key={i} className={`rounded-lg border p-4 ${style.bg} ${style.border}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs font-semibold ${style.text}`}>{item.priority}</span>
                      <span className="text-sm font-medium text-gray-900">{item.title}</span>
                    </div>
                    <span className={`flex-shrink-0 text-xs ${style.text} opacity-70`}>{item.deadline}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-gray-700">{item.detail}</p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Positive signals */}
      {result.positive_signals.length > 0 && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-green-700 mb-2">What's working</p>
          <ul className="space-y-1">
            {result.positive_signals.map((signal, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-green-700">
                <span className="mt-0.5 flex-shrink-0">✓</span>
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
