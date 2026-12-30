'use client';

import { useMemo } from 'react';
import { useApp } from '@/lib/AppContext';

export interface AttentionItem {
  id: string;
  title: string;
  detail: string;
  source: string;
  actionLabel: string;
  href: string;
  severity: 'danger' | 'warning' | 'info';
}

/**
 * Single source of truth for live Action Inbox items across the entire shell
 * (desktop rail badge, tablet/mobile topbar bell, mobile bottom bar badge, and drawer).
 * Derived directly from AppContext — zero duplicate fetches or hardcoded mock alerts.
 */
export function useAttentionItems() {
  const { shipments, ddsSubmissions, satelliteResults } = useApp();

  const items = useMemo<AttentionItem[]>(() => {
    const list: AttentionItem[] = [];

    const flaggedPlots = (satelliteResults || []).filter(
      (r) => r.deforestationDetected || String(r.status || '').toLowerCase() === 'non-compliant'
    );
    if (flaggedPlots.length > 0) {
      list.push({
        id: 'sat-risk',
        title: `${flaggedPlots.length} deforestation alert${flaggedPlots.length > 1 ? 's' : ''}`,
        detail: 'Investigate flagged plot evidence before preparing a DDS',
        source: 'Satellite Screening',
        actionLabel: 'Review plots',
        href: '/farmers?status=risk',
        severity: 'danger',
      });
    }

    const emptyShipments = (shipments || []).filter((s) => (s.farmer_count ?? 0) === 0);
    if (emptyShipments.length > 0) {
      const first = emptyShipments[0];
      list.push({
        id: 'empty-shipments',
        title:
          emptyShipments.length === 1
            ? `"${first.shipment_name}" needs farm plots`
            : `${emptyShipments.length} shipments missing farm plots`,
        detail: 'Drop Excel/CSV/KML or send a supplier collection request — GPS healing & satellite checks run automatically',
        source: emptyShipments.length === 1 ? 'Shipment' : 'Shipments',
        actionLabel: 'Add farms or request',
        href: emptyShipments.length === 1 ? `/shipments/import?shipment=${first.id}` : '/shipments/list',
        severity: 'warning',
      });
    }

    const draftShipments = (shipments || []).filter(
      (s) => String(s.status || '').toLowerCase() === 'draft' && (s.farmer_count ?? 0) > 0
    );
    if (draftShipments.length > 0) {
      const first = draftShipments[0];
      list.push({
        id: 'draft-shipments',
        title: `${draftShipments.length} draft shipment${draftShipments.length > 1 ? 's' : ''} need review`,
        detail:
          draftShipments.length === 1
            ? `${first.shipment_name} — verify plots & evidence before preparing DDS`
            : 'Verify plot checks & evidence before preparing DDS',
        source: draftShipments.length === 1 ? first.shipment_name : 'Shipments',
        actionLabel: 'Review batch',
        href: draftShipments.length === 1 ? `/shipments/${first.id}` : '/shipments/list',
        severity: 'info',
      });
    }

    const pendingDds = (ddsSubmissions || []).filter((d) => {
      const st = String(d.status || '').toLowerCase();
      return st === 'draft' || st === 'pending';
    });
    if (pendingDds.length > 0) {
      list.push({
        id: 'draft-dds',
        title: `${pendingDds.length} Due Diligence Statement${pendingDds.length > 1 ? 's' : ''} pending`,
        detail: 'Review details, export TRACES NT XML, or track reference number',
        source: 'Due Diligence (DDS)',
        actionLabel: 'Open DDS',
        href: '/dds',
        severity: 'info',
      });
    }

    return list;
  }, [shipments, ddsSubmissions, satelliteResults]);

  const urgentCount = useMemo(
    () => items.filter((i) => i.severity === 'danger' || i.severity === 'warning').length,
    [items]
  );

  return {
    items,
    urgentCount,
    totalCount: items.length,
  };
}
