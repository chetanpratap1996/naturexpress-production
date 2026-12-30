// lib/eoConsensusEngine.ts — Tier 3 Multi-Source Earth Observation Consensus Engine
// Combines CDSE Sentinel-2 optical, Sentinel-1 SAR VH, JRC GFC2020 V4, RADD 10m radar alerts,
// and FAO Whisp perennial-crop decision signals into one transparent Agreement Score.
// Also supports an optional remote Python/GEE Whisp microservice via EO_WHISP_WORKER_URL.

export type EoSignalVote = 'clear' | 'risk' | 'inconclusive' | 'unavailable';

export interface EoLayerInput {
  sentinel2Optical?: EoSignalVote;
  sentinel1Sar?: EoSignalVote;
  jrcGfc2020V4?: EoSignalVote;
  raddRadarAlert?: EoSignalVote;
  whispPcrop?: EoSignalVote;
  agroforestryContext?: boolean;
}

export interface EoLayerDetail {
  layer: string;
  vote: EoSignalVote;
  weight: number;
}

export interface EoConsensusResult {
  agreementScorePct: number; // 0..100 share of active weighted signals agreeing with verdict
  verdict: 'clear' | 'disputed_false_positive' | 'confirmed_risk' | 'insufficient_data';
  activeLayerCount: number;
  summary: string;
  layers: EoLayerDetail[];
}

const LAYER_WEIGHTS = {
  sentinel2Optical: 25,
  sentinel1Sar: 25,
  jrcGfc2020V4: 15,
  raddRadarAlert: 20,
  whispPcrop: 15,
} as const;

export function computeEoConsensus(input: EoLayerInput): EoConsensusResult {
  const layers: EoLayerDetail[] = [
    { layer: 'Sentinel-2 Optical (NDVI/EVI)', vote: input.sentinel2Optical ?? 'unavailable', weight: LAYER_WEIGHTS.sentinel2Optical },
    { layer: 'Sentinel-1 SAR (Cloud-Piercing)', vote: input.sentinel1Sar ?? 'unavailable', weight: LAYER_WEIGHTS.sentinel1Sar },
    { layer: 'JRC GFC2020 V4 Baseline', vote: input.jrcGfc2020V4 ?? 'unavailable', weight: LAYER_WEIGHTS.jrcGfc2020V4 },
    { layer: 'RADD 10m Radar Disturbance', vote: input.raddRadarAlert ?? 'unavailable', weight: LAYER_WEIGHTS.raddRadarAlert },
    { layer: 'FAO Whisp (risk_pcrop)', vote: input.whispPcrop ?? 'unavailable', weight: LAYER_WEIGHTS.whispPcrop },
  ];

  const active = layers.filter((l) => l.vote === 'clear' || l.vote === 'risk');
  if (active.length === 0) {
    return {
      agreementScorePct: 0,
      verdict: 'insufficient_data',
      activeLayerCount: 0,
      summary: 'No active satellite or forest-baseline layers returned a decisive signal.',
      layers,
    };
  }

  const totalWeight = active.reduce((s, l) => s + l.weight, 0);
  const clearWeight = active.filter((l) => l.vote === 'clear').reduce((s, l) => s + l.weight, 0);
  const riskWeight = active.filter((l) => l.vote === 'risk').reduce((s, l) => s + l.weight, 0);

  const clearPct = Math.round((clearWeight / totalWeight) * 100);
  const riskPct = Math.round((riskWeight / totalWeight) * 100);

  // Classic shade-coffee false-positive pattern: ONLY JRC flags forest cover,
  // while optical, SAR, RADD, and Whisp do NOT flag risk.
  const onlyJrcFlagsRisk =
    input.jrcGfc2020V4 === 'risk' &&
    input.sentinel1Sar !== 'risk' &&
    input.raddRadarAlert !== 'risk' &&
    input.sentinel2Optical !== 'risk' &&
    input.whispPcrop !== 'risk' &&
    (input.sentinel2Optical === 'clear' || input.agroforestryContext);

  if (onlyJrcFlagsRisk) {
    return {
      agreementScorePct: clearPct,
      verdict: 'disputed_false_positive',
      activeLayerCount: active.length,
      summary: 'JRC GFC2020 flagged canopy cover, but radar/optical monitoring shows no post-2020 clearing — likely shade-grown coffee / agroforestry false positive.',
      layers,
    };
  }

  if (riskPct >= 60 || (input.sentinel1Sar === 'risk' && input.raddRadarAlert === 'risk')) {
    return {
      agreementScorePct: riskPct,
      verdict: 'confirmed_risk',
      activeLayerCount: active.length,
      summary: `Confirmed deforestation risk (${riskPct}% weighted layer agreement across ${active.length} active sources).`,
      layers,
    };
  }

  if (clearPct >= 70) {
    return {
      agreementScorePct: clearPct,
      verdict: 'clear',
      activeLayerCount: active.length,
      summary: `Clear across ${active.length} active EO layer(s) (${clearPct}% weighted agreement).`,
      layers,
    };
  }

  return {
    agreementScorePct: Math.max(clearPct, riskPct),
    verdict: 'disputed_false_positive',
    activeLayerCount: active.length,
    summary: `Mixed EO signals (${clearPct}% clear vs ${riskPct}% risk). Log a signed agronomist/field review before filing DDS.`,
    layers,
  };
}

/**
 * Optional pluggable caller for an external Python/GEE Whisp + JRC + RADD microservice.
 * Returns null gracefully when EO_WHISP_WORKER_URL is not configured.
 */
export async function fetchRemoteWhispSecondOpinion(payload: {
  plotId: string;
  geometry: unknown;
  commodity?: string;
}): Promise<EoLayerInput | null> {
  const endpoint = process.env.EO_WHISP_WORKER_URL?.trim();
  if (!endpoint) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${endpoint.replace(/\/+$/, '')}/screen`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.EO_WHISP_WORKER_TOKEN
          ? { Authorization: `Bearer ${process.env.EO_WHISP_WORKER_TOKEN}` }
          : {}),
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      jrcGfc2020V4: data.jrcGfc2020V4,
      raddRadarAlert: data.raddRadarAlert,
      whispPcrop: data.whispPcrop,
    };
  } catch {
    return null;
  }
}
