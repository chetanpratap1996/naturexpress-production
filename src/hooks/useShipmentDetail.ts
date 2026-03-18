'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@supabase/supabase-js'

export interface ShipmentFarmer {
  id: string
  farmer_name: string
  farmer_id: string | null
  phone: string | null
  village: string | null
  district: string | null
  state: string | null
  gps_latitude: number
  gps_longitude: number
  land_area_hectares: number
  plot_number: string | null
  survey_number: string | null
  gps_verified: boolean
  satellite_status: 'pending' | 'compliant' | 'risk' | 'failed'
  satellite_checked_at: string | null
  deforestation_detected: boolean
  crop_type: string
  certification: string | null
  notes: string | null
  created_at: string
}

export interface ShipmentCompliance {
  total: number
  compliant: number
  risk: number
  pending: number
  failed: number
  deforested: number
  gps_verified: number
  total_land_ha: number
}

export interface ShipmentDetail {
  shipment: {
    id: string
    shipment_name: string
    product_type: string
    destination_country: string
    status: string
    payment_status: string
    amount_paid: number
    farmer_count: number
    total_land_area: number
    compliance_score: number | null
    risk_level: string | null
    pdf_url: string | null
    xml_url: string | null
    created_at: string
    updated_at: string
    completed_at: string | null
  }
  farmers: ShipmentFarmer[]
  compliance: ShipmentCompliance
  payments: Array<{
    id: string
    gateway: string
    status: string
    amount_requested: number
    amount_captured: number
    currency: string
    initiated_at: string
    confirmed_at: string | null
  }>
}

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export function useShipmentDetail(shipmentId: string | null) {
  const [data, setData] = useState<ShipmentDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!shipmentId) return
    setLoading(true)
    setError(null)
    try {
      const supabase = getSupabase()
      const { data: result, error: rpcError } = await supabase
        .rpc('get_shipment_detail', { p_shipment_id: shipmentId })
      if (rpcError) throw rpcError
      setData(result as ShipmentDetail)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load shipment')
    } finally {
      setLoading(false)
    }
  }, [shipmentId])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!shipmentId) return
    const supabase = getSupabase()
    const channel = supabase
      .channel(`shipment-${shipmentId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'shipment_farmers',
        filter: `shipment_id=eq.${shipmentId}`,
      }, () => { load() })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [shipmentId, load])

  return { data, loading, error, refetch: load }
}
