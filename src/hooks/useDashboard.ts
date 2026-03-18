'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'

export interface DashboardData {
  user: {
    id: string
    email: string
    company_name: string
    plan: 'Free' | 'Basic' | 'Pro' | 'Enterprise'
    onboarded: boolean
    logo_url: string | null
    company_city: string | null
    company_state: string | null
    contact_person: string | null
    notification_settings: Record<string, boolean> | null
    email_settings: Record<string, boolean> | null
  }
  metrics: {
    total_shipments: number
    active_shipments: number
    completed_shipments: number
    total_farmers: number
    compliant_farmers: number
    risk_farmers: number
    pending_checks: number
    total_dds: number
    submitted_dds: number
    overall_compliance_pct: number | null
  }
  recent_shipments: Array<{
    id: string
    shipment_name: string
    product_type: string
    destination_country: string
    status: string
    payment_status: string
    farmer_count: number
    compliance_score: number
    risk_level: string
    created_at: string
  }>
  pending_satellite: Array<{
    id: string
    farmer_name: string
    village: string
    district: string
    shipment_id: string
    satellite_status: string
    gps_verified: boolean
    created_at: string
  }>
  recent_dds: Array<{
    id: string
    reference_number: string
    hs_code: string
    buyer_name: string
    status: string
    created_at: string
  }>
}

export function useDashboard() {
  const supabase = createClientComponentClient()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data: result, error: rpcError } = await supabase
        .rpc('get_dashboard_data')

      if (rpcError) throw rpcError
      setData(result as DashboardData)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load dashboard'
      setError(msg)
      console.error('[useDashboard]', err)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => { load() }, [load])

  // Subscribe to real-time satellite status changes
  useEffect(() => {
    const channel = supabase
      .channel('dashboard-realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'shipment_farmers',
          filter: `satellite_status=neq.pending`,
        },
        () => {
          // Re-fetch dashboard when satellite status changes
          load()
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [supabase, load])

  return { data, loading, error, refetch: load }
}
