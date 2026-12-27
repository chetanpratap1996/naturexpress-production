// @deprecated Legacy single-day Sentinel Hub service — do NOT use for EUDR verification.
// Use lib/satelliteVerifyCore.ts (multi-sensor Sentinel-2 + Sentinel-1 Statistical API).
interface SentinelAuthResponse {
  access_token: string;
  expires_in: number;
}

interface SatelliteCheckResult {
  coordinates: { lat: number; lng: number };
  status: 'compliant' | 'risk' | 'pending';
  deforestationDetected: boolean;
  baselineYear: number;
  confidence: number;
  message: string;
  ndvi2020?: number; // Forest density in 2020
  ndvi2024?: number; // Current forest density
  forestLossPercent?: number;
}

// Get Sentinel Hub access token
async function getSentinelToken(): Promise<string> {
  const clientId = process.env.SENTINEL_HUB_CLIENT_ID;
  const clientSecret = process.env.SENTINEL_HUB_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.warn('Sentinel Hub credentials missing, using fallback logic');
    return '';
  }

  try {
    const response = await fetch('https://services.sentinel-hub.com/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    const data: SentinelAuthResponse = await response.json();
    return data.access_token;
  } catch (error) {
    console.error('Sentinel Hub auth error:', error);
    return '';
  }
}

// Calculate NDVI (Normalized Difference Vegetation Index) for forest detection
async function getNDVI(
  lat: number,
  lng: number,
  date: string,
  token: string
): Promise<number | null> {
  
  if (!token) return null; // Skip if no credentials

  try {
    // Sentinel Hub API call for NDVI
    const bbox = [
      lng - 0.001, // ~100m radius
      lat - 0.001,
      lng + 0.001,
      lat + 0.001,
    ];

    const evalscript = `
      //VERSION=3
      function setup() {
        return {
          input: ["B04", "B08"],
          output: { bands: 1 }
        };
      }
      function evaluatePixel(sample) {
        let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
        return [ndvi];
      }
    `;

    const response = await fetch('https://services.sentinel-hub.com/api/v1/process', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: {
          bounds: {
            bbox: bbox,
            properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' },
          },
          data: [{
            type: 'sentinel-2-l2a',
            dataFilter: {
              timeRange: {
                from: `${date}T00:00:00Z`,
                to: `${date}T23:59:59Z`,
              },
            },
          }],
        },
        output: {
          width: 100,
          height: 100,
          responses: [{ identifier: 'default', format: { type: 'application/json' } }],
        },
        evalscript: evalscript,
      }),
    });

    if (!response.ok) {
      throw new Error(`Sentinel API error: ${response.status}`);
    }

    const data = await response.json();
    // Extract average NDVI from response
    return data.outputs?.[0]?.data?.[0] || null;

  } catch (error) {
    console.error('NDVI calculation error:', error);
    return null;
  }
}

// Main satellite check function
export async function checkSatelliteDeforestation(
  latitude: number,
  longitude: number
): Promise<SatelliteCheckResult> {
  
  try {
    // Get Sentinel Hub token
    const token = await getSentinelToken();

    let ndvi2020: number | null = null;
    let ndvi2024: number | null = null;

    if (token) {
      // Check Dec 2020 (EUDR baseline)
      ndvi2020 = await getNDVI(latitude, longitude, '2020-12-31', token);
      
      // Check current (2024)
      ndvi2024 = await getNDVI(latitude, longitude, '2024-12-31', token);
    }

    // Calculate deforestation
    let deforestationDetected = false;
    let forestLossPercent = 0;
    let status: 'compliant' | 'risk' | 'pending' = 'pending';
    let confidence = 0;

    if (ndvi2020 !== null && ndvi2024 !== null) {
      // NDVI > 0.5 = dense forest
      // NDVI 0.2-0.5 = vegetation
      // NDVI < 0.2 = bare land/deforested

      const wasForest = ndvi2020 > 0.3; // Had vegetation in 2020
      const isForest = ndvi2024 > 0.3;  // Has vegetation now

      if (wasForest && !isForest) {
        deforestationDetected = true;
        forestLossPercent = ((ndvi2020 - ndvi2024) / ndvi2020) * 100;
        status = 'risk';
        confidence = 85;
      } else {
        status = 'compliant';
        confidence = 95;
      }
    } else {
      // Never silently mark unverifiable plots as compliant
      const isHighRiskRegion = checkHighRiskRegion(latitude, longitude);
      status = isHighRiskRegion ? 'risk' : 'pending';
      confidence = 0;
      deforestationDetected = isHighRiskRegion;
    }

    return {
      coordinates: { lat: latitude, lng: longitude },
      status,
      deforestationDetected,
      baselineYear: 2020,
      confidence,
      ndvi2020: ndvi2020 || undefined,
      ndvi2024: ndvi2024 || undefined,
      forestLossPercent,
      message:
        status === 'pending'
          ? 'Live satellite imagery unavailable. Manual verification required before declaring compliance.'
          : deforestationDetected
          ? `⚠️ Deforestation risk detected${forestLossPercent > 0 ? `: ${forestLossPercent.toFixed(1)}% forest loss since 2020` : ' (high-risk region)'}`
          : `✅ No deforestation detected. Forest cover maintained since 2020.`,
    };

  } catch (error) {
    console.error('Satellite check error:', error);
    
    // Fallback to geographic risk
    const isHighRisk = checkHighRiskRegion(latitude, longitude);
    
    return {
      coordinates: { lat: latitude, lng: longitude },
      status: isHighRisk ? 'risk' : 'pending',
      deforestationDetected: false,
      baselineYear: 2020,
      confidence: 50,
      message: 'Satellite data temporarily unavailable. Using geographic risk assessment.',
    };
  }
}

// Geographic risk zones (when satellite fails)
function checkHighRiskRegion(lat: number, lng: number): boolean {
  const highRiskZones = [
    // Amazon Basin
    { latMin: -10, latMax: 5, lngMin: -75, lngMax: -50 },
    // Southeast Asia palm oil
    { latMin: -5, latMax: 10, lngMin: 95, lngMax: 125 },
    // Central Africa
    { latMin: -5, latMax: 10, lngMin: 10, lngMax: 30 },
  ];
  
  return highRiskZones.some(zone => 
    lat >= zone.latMin && lat <= zone.latMax &&
    lng >= zone.lngMin && lng <= zone.lngMax
  );
}

// Batch check (used during CSV upload)
export async function batchCheckSatellite(
  farmers: Array<{ lat: number; lng: number; id: string }>
): Promise<Map<string, SatelliteCheckResult>> {
  
  const results = new Map<string, SatelliteCheckResult>();
  
  console.log(`Starting satellite verification for ${farmers.length} farmers...`);
  
  // Process in batches of 5 to avoid rate limits
  const batchSize = 5;
  for (let i = 0; i < farmers.length; i += batchSize) {
    const batch = farmers.slice(i, i + batchSize);
    
    const batchResults = await Promise.all(
      batch.map(f => checkSatelliteDeforestation(f.lat, f.lng))
    );
    
    batch.forEach((farmer, index) => {
      results.set(farmer.id, batchResults[index]);
    });
    
    console.log(`Processed ${Math.min(i + batchSize, farmers.length)}/${farmers.length} farmers`);
  }
  
  return results;
}

export type { SatelliteCheckResult };