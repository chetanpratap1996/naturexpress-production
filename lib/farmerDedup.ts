// lib/farmerDedup.ts — Fuzzy duplicate farmer & estate detector powered by fuse.js
// Catches "Ramesh Kumar" vs "Ramesh K." vs "R. Kumar" within close GPS proximity
// before a broker accidentally double-counts a farm plot in one EUDR shipment.

import Fuse from 'fuse.js';

export interface DedupCandidate {
  id?: string;
  farmer_name: string;
  village?: string | null;
  gps_latitude?: number | null;
  gps_longitude?: number | null;
}

export interface FuzzyDuplicateMatch {
  primaryName: string;
  duplicateName: string;
  score: number; // 0 = exact match, closer to 0 = stronger match
  distanceMeters: number | null;
  reason: string;
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function detectFuzzyDuplicateFarmers(
  farmers: DedupCandidate[],
  maxNameScore = 0.28,
  maxDistanceMeters = 250
): FuzzyDuplicateMatch[] {
  if (farmers.length < 2) return [];

  const matches: FuzzyDuplicateMatch[] = [];
  const seenPairs = new Set<string>();

  const fuse = new Fuse(
    farmers.map((f, idx) => ({ ...f, _idx: idx })),
    {
      keys: ['farmer_name', 'village'],
      includeScore: true,
      threshold: maxNameScore,
    }
  );

  farmers.forEach((f, idx) => {
    const results = fuse.search(f.farmer_name);
    for (const r of results) {
      const otherIdx = r.item._idx;
      if (otherIdx <= idx) continue;
      const key = `${idx}-${otherIdx}`;
      if (seenPairs.has(key)) continue;

      const score = r.score ?? 1;
      const other = farmers[otherIdx];
      let distanceMeters: number | null = null;
      if (
        Number.isFinite(f.gps_latitude) &&
        Number.isFinite(f.gps_longitude) &&
        Number.isFinite(other.gps_latitude) &&
        Number.isFinite(other.gps_longitude)
      ) {
        distanceMeters = haversineMeters(
          Number(f.gps_latitude),
          Number(f.gps_longitude),
          Number(other.gps_latitude),
          Number(other.gps_longitude)
        );
      }

      if (distanceMeters === null || distanceMeters <= maxDistanceMeters) {
        seenPairs.add(key);
        matches.push({
          primaryName: f.farmer_name,
          duplicateName: other.farmer_name,
          score: Math.round(score * 1000) / 1000,
          distanceMeters,
          reason:
            distanceMeters !== null
              ? `Similar name and GPS points are only ${distanceMeters}m apart.`
              : `Very similar farmer/estate name (match score ${Math.round((1 - score) * 100)}%).`,
        });
      }
    }
  });

  return matches;
}
