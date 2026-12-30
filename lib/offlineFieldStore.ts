// lib/offlineFieldStore.ts — Tier 2 Dexie IndexedDB Offline Field Capture Queue
// Built for zero-signal agricultural estates (Coorg, Wayanad, Chikmagalur, Kerala).
// Stores walked polygons, GPS points, farmer consent timestamps, and sync state locally.

import Dexie, { type Table } from 'dexie';
import type { EUDRGeometry } from './geojsonUtils';

export interface OfflinePlotRecord {
  localId?: number;
  clientUuid: string;
  shipmentId?: string | null;
  farmerName: string;
  village?: string;
  cropType?: string;
  landAreaHa: number;
  gpsLatitude: number;
  gpsLongitude: number;
  geometry: EUDRGeometry;
  consentCapturedAt?: string;
  capturedAt: string;
  syncStatus: 'pending' | 'synced' | 'failed';
  lastError?: string;
}

class NatureXpressOfflineDB extends Dexie {
  plots!: Table<OfflinePlotRecord, number>;

  constructor() {
    super('naturexpress_eudr_offline_v1');
    this.version(1).stores({
      plots: '++localId, &clientUuid, shipmentId, syncStatus, capturedAt',
    });
  }
}

let dbInstance: NatureXpressOfflineDB | null = null;

export function getOfflineFieldDb(): NatureXpressOfflineDB {
  if (!dbInstance) {
    dbInstance = new NatureXpressOfflineDB();
  }
  return dbInstance;
}

export async function queueOfflinePlot(
  plot: Omit<OfflinePlotRecord, 'localId' | 'capturedAt' | 'syncStatus'>
): Promise<number> {
  const db = getOfflineFieldDb();
  return db.plots.add({
    ...plot,
    capturedAt: new Date().toISOString(),
    syncStatus: 'pending',
  });
}

export async function listPendingOfflinePlots(): Promise<OfflinePlotRecord[]> {
  const db = getOfflineFieldDb();
  return db.plots.where('syncStatus').equals('pending').sortBy('capturedAt');
}

export async function markOfflinePlotSynced(localId: number): Promise<void> {
  const db = getOfflineFieldDb();
  await db.plots.update(localId, { syncStatus: 'synced', lastError: undefined });
}

export async function markOfflinePlotFailed(localId: number, errorMessage: string): Promise<void> {
  const db = getOfflineFieldDb();
  await db.plots.update(localId, { syncStatus: 'failed', lastError: errorMessage });
}
