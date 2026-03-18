'use client'
import { useEffect, useState, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'

export interface DashboardMetrics {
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

export interface DashboardUser {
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

export interface RecentShipment {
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
}

export interface PendingSatellite {
  id: string
  farmer_name: string
  village: string
  district: string
  shipment_id: string
  satellite_status: string
  gps_verified: boolean
  created_at: string
}

export interface RecentDDS {
  id: string
  reference_number: string
  hs_code: string
  buyer_name: string
  status: string
  created_at: string
}

export interface DashboardData {
  user: DashboardUser
  metrics: DashboardMetrics
  recent_shipments: RecentShipment[]
  pending_satellite: PendingSatellite[]
  recent_dds: RecentDDS[]
}

function getSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export function useDashboard() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const supabase = getSupabase()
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
  }, [])

  useEffect(() => { load() }, [load])

  // Real-time: re-fetch when satellite_status changes
  useEffect(() => {
    const supabase = getSupabase()
    const channel = supabase
      .channel('dashboard-realtime')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'shipment_farmers' },
        () => { load() }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [load])

  return { data, loading, error, refetch: load }
}
