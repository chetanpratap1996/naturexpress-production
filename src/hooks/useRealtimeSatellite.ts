'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export interface FarmerStatus {
  id: string;
  farmer_name: string;
  satellite_status: string;
  deforestation_detected: boolean;
  satellite_checked_at: string | null;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  village: string | null;
  district: string | null;
  state: string | null;
  crop_type: string | null;
  shipment_id: string;
}

interface UseRealtimeSatelliteProps {
  shipmentId?: string;   // if provided, scope to one shipment
  userId: string;
}

export function useRealtimeSatellite({ shipmentId, userId }: UseRealtimeSatelliteProps) {
  const [farmers, setFarmers] = useState<FarmerStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  const loadFarmers = useCallback(async () => {
    let q = supabase
      .from('shipment_farmers')
      .select('id,farmer_name,satellite_status,deforestation_detected,satellite_checked_at,gps_latitude,gps_longitude,land_area_hectares,village,district,state,crop_type,shipment_id')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .order('farmer_name');

    if (shipmentId) q = q.eq('shipment_id', shipmentId);

    const { data } = await q;
    const list = (data ?? []) as FarmerStatus[];
    setFarmers(list);
    setPendingCount(list.filter(f => f.satellite_status === 'pending').length);
    setLoading(false);
  }, [userId, shipmentId]);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void loadFarmers();
    }, 0);

    // Realtime subscription
    const channelName = shipmentId
      ? `satellite-${shipmentId}`
      : `satellite-user-${userId}`;

    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'shipment_farmers',
          filter: shipmentId
            ? `shipment_id=eq.${shipmentId}`
            : `user_id=eq.${userId}`,
        },
        (payload) => {
          const updated = payload.new as FarmerStatus;
          setFarmers(prev => {
            const next = prev.map(f => f.id === updated.id ? { ...f, ...updated } : f);
            setPendingCount(next.filter(f => f.satellite_status === 'pending').length);
            return next;
          });
          setLastUpdate(new Date());
        }
      )
      .subscribe();

    return () => {
      clearTimeout(initialTimer);
      supabase.removeChannel(channel);
    };
  }, [loadFarmers, userId, shipmentId]);

  const refresh = useCallback(() => {
    setLoading(true);
    loadFarmers();
  }, [loadFarmers]);

  return { farmers, loading, lastUpdate, pendingCount, refresh };
}
