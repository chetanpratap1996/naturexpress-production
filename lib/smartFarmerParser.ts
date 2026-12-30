/**
 * lib/smartFarmerParser.ts
 * Zero-API, instant (<1ms) offline parser for real-world messy Indian farmer messages:
 * - WhatsApp replies ("Ramesh Gowda, 9845012345, Mudigere, 2 acres 20 guntas, Sy No 45/2, 13.3161, 75.7720")
 * - Google Maps URLs (?q=lat,lng, @lat,lng,17z, ll=lat,lng, /search/lat,+lng)
 * - Swapped [lng, lat] or DMS coordinates
 * - Multi-line batch paste (one farmer per line)
 * - Compound Indian RTC area units (acres+guntas, acres+cents, bigha, sq.ft, ha)
 */

import { normalizeCoordinatePair, parseAreaToHectares } from './eudrInputNormalizer';
import { parseIndianLandAreaToHectares } from './indiaLandUnits';
import { normalizeWhatsAppPhone } from './whatsappDeepLink';

export interface SmartParsedFarmer {
  rawText: string;
  farmerName: string;
  phone: string;
  village: string;
  surveyNumber: string;
  cropType: string;
  gpsLatitude: number | null;
  gpsLongitude: number | null;
  coordsSwapped: boolean;
  coordsFromMapsUrl: boolean;
  landAreaHa: number | null;
  rawAreaText: string;
  requiresPolygon: boolean;
  areaWarning?: string;
  confidence: 'high' | 'medium' | 'low';
  missingFields: string[];
  autoFixes: string[];
}

const CROP_PATTERNS: Array<{ match: RegExp; label: string }> = [
  { match: /\b(arabica)\b/i, label: 'Arabica Coffee' },
  { match: /\b(robusta)\b/i, label: 'Robusta Coffee' },
  { match: /\b(coffee|kaapi)\b/i, label: 'Coffee' },
  { match: /\b(cocoa|cacao)\b/i, label: 'Cocoa' },
  { match: /\b(rubber|latex)\b/i, label: 'Rubber' },
  { match: /\b(black\s*pepper|pepper)\b/i, label: 'Black Pepper' },
  { match: /\b(cardamom)\b/i, label: 'Cardamom' },
  { match: /\b(palm\s*oil|oil\s*palm)\b/i, label: 'Oil Palm' },
  { match: /\b(soy|soya|soybean|soyabean)\b/i, label: 'Soya' },
  { match: /\b(timber|wood|teak|rosewood)\b/i, label: 'Wood / Timber' },
];

const MAPS_COORD_PATTERNS: RegExp[] = [
  /@(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)/i,
  /[?&](?:q|ll|query|destination|center)=(-?\d{1,3}\.\d+)(?:%2C|,)\+?(-?\d{1,3}\.\d+)/i,
  /\/search\/(-?\d{1,3}\.\d+)(?:%2C|,)\+?(-?\d{1,3}\.\d+)/i,
];

function extractCoordinatesFromText(text: string): {
  lat: number | null;
  lng: number | null;
  swapped: boolean;
  fromMapsUrl: boolean;
  consumed: string[];
} {
  const consumed: string[] = [];

  // 1. Check Google Maps / geo URLs first
  const urlMatch = text.match(/https?:\/\/\S+/i);
  if (urlMatch) {
    const url = urlMatch[0];
    for (const pat of MAPS_COORD_PATTERNS) {
      const m = url.match(pat);
      if (m) {
        const norm = normalizeCoordinatePair(m[1], m[2]);
        if (norm.latitude !== null && norm.longitude !== null) {
          consumed.push(url);
          return {
            lat: norm.latitude,
            lng: norm.longitude,
            swapped: norm.swapped,
            fromMapsUrl: true,
            consumed,
          };
        }
      }
    }
  }

  // 2. Look for DMS coordinate pair (e.g. 13°18'57.6"N 75°46'19.2"E)
  const dmsPair = text.match(
    /(-?\d{1,3}\s*°\s*\d{1,2}\s*['′]\s*(?:\d+(?:\.\d+)?\s*["″]\s*)?[NS])[\s,;]+(-?\d{1,3}\s*°\s*\d{1,2}\s*['′]\s*(?:\d+(?:\.\d+)?\s*["″]\s*)?[EW])/i
  );
  if (dmsPair) {
    const norm = normalizeCoordinatePair(dmsPair[1], dmsPair[2]);
    if (norm.latitude !== null && norm.longitude !== null) {
      consumed.push(dmsPair[0]);
      return {
        lat: norm.latitude,
        lng: norm.longitude,
        swapped: norm.swapped,
        fromMapsUrl: false,
        consumed,
      };
    }
  }

  // 3. Look for decimal lat/lng pair with >= 3 decimals (avoids matching survey numbers like 45/2 or 12.5 acres)
  const decPair = text.match(/(-?\d{1,3}\.\d{3,})\s*°?\s*([NS])?[\s,;]+(-?\d{1,3}\.\d{3,})\s*°?\s*([EW])?/i);
  if (decPair) {
    const rawA = `${decPair[1]}${decPair[2] || ''}`;
    const rawB = `${decPair[3]}${decPair[4] || ''}`;
    const norm = normalizeCoordinatePair(rawA, rawB);
    if (norm.latitude !== null && norm.longitude !== null) {
      consumed.push(decPair[0]);
      return {
        lat: norm.latitude,
        lng: norm.longitude,
        swapped: norm.swapped,
        fromMapsUrl: false,
        consumed,
      };
    }
  }

  return { lat: null, lng: null, swapped: false, fromMapsUrl: false, consumed };
}

function extractArea(text: string): {
  hectares: number | null;
  rawAreaText: string;
  requiresPolygon: boolean;
  warning?: string;
  consumed?: string;
} {
  // Compound RTC units first ("2 acres 20 guntas", "2A 20G", "1 acre 50 cents")
  const compound = text.match(
    /\b(\d+(?:\.\d+)?\s*(?:acres?|ac|a)\s*(?:and\s*)?\d+(?:\.\d+)?\s*(?:guntas?|gunthas?|g|cents?|c))\b/i
  );
  if (compound) {
    const parsed = parseIndianLandAreaToHectares(compound[1]);
    if (parsed) {
      return {
        hectares: parsed.hectares,
        rawAreaText: compound[1].trim(),
        requiresPolygon: parsed.requiresPolygon,
        warning: parsed.warning,
        consumed: compound[0],
      };
    }
  }

  // Single unit expression ("3.5 ha", "6 acres", "150 cents", "40 gunthas", "4 bigha", "2500 sq m")
  const single = text.match(
    /\b(\d[\d,]*(?:\.\d+)?\s*(?:hectares?|ha|hec|acres?|ac|guntas?|gunthas?|cents?|bighas?|sq\.?\s*ft|sqft|sq\.?\s*m|sqm|m2|m²))\b/i
  );
  if (single) {
    const rtc = parseIndianLandAreaToHectares(single[1]);
    const gen = rtc ?? null;
    if (gen) {
      return {
        hectares: gen.hectares,
        rawAreaText: single[1].trim(),
        requiresPolygon: gen.requiresPolygon,
        warning: gen.warning,
        consumed: single[0],
      };
    }
    const fallback = parseAreaToHectares(single[1]);
    if (fallback.hectares !== null) {
      return {
        hectares: fallback.hectares,
        rawAreaText: single[1].trim(),
        requiresPolygon: fallback.hectares > 4,
        consumed: single[0],
      };
    }
  }

  return { hectares: null, rawAreaText: '', requiresPolygon: false };
}

const NUMBER_WORDS: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
  six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
  eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15',
  sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19',
  twenty: '20', thirty: '30', forty: '40', fifty: '50',
  sixty: '60', seventy: '70', eighty: '80', ninety: '90',
  half: '0.5', quarter: '0.25',
};

/**
 * Normalizes spoken dictation phrases into machine-parseable numbers:
 * e.g. "two acres twenty guntas" -> "2 acres 20 guntas"
 *      "one point five hectares" -> "1.5 hectares"
 */
export function normalizeSpokenNumbers(input: string): string {
  let text = String(input || '');
  // Convert compound tens + ones ("twenty five" -> "25")
  text = text.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\s-]+(one|two|three|four|five|six|seven|eight|nine)\b/gi,
    (_, tens: string, ones: string) =>
      String(Number(NUMBER_WORDS[tens.toLowerCase()]) + Number(NUMBER_WORDS[ones.toLowerCase()]))
  );
  // Convert "X point Y" ("one point five" -> "1.5")
  text = text.replace(
    /\b(\d+|zero|one|two|three|four|five|six|seven|eight|nine)\s+point\s+(\d+|zero|one|two|three|four|five|six|seven|eight|nine)\b/gi,
    (_, a: string, b: string) => {
      const da = NUMBER_WORDS[a.toLowerCase()] ?? a;
      const db = NUMBER_WORDS[b.toLowerCase()] ?? b;
      return `${da}.${db}`;
    }
  );
  // Convert standalone number words ONLY when near land units or "survey"/"plot"/"number"
  text = text.replace(
    /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|half|quarter)\b(?=\s+(?:acres?|ac|guntas?|gunthas?|cents?|bighas?|hectares?|ha|sq|survey|plot|point))/gi,
    (w: string) => NUMBER_WORDS[w.toLowerCase()] ?? w
  );
  return text;
}

/**
 * Parse a single messy WhatsApp message or comma-separated line into structured farmer + farm details.
 */
export function parseSmartFarmerText(rawInput: string): SmartParsedFarmer {
  const rawText = String(rawInput || '').trim();
  const autoFixes: string[] = [];
  let working = normalizeSpokenNumbers(rawText);
  if (working !== rawText) {
    autoFixes.push('Converted spoken numbers to digits');
  }

  // 1. Coordinates (Maps URL / DMS / decimal pair)
  const coords = extractCoordinatesFromText(working);
  for (const c of coords.consumed) working = working.replace(c, ' , ');
  if (coords.fromMapsUrl) autoFixes.push('Extracted GPS from Google Maps link');
  if (coords.swapped) autoFixes.push('Auto-corrected swapped [lng, lat] order');

  // 2. Phone number (Indian 10-digit mobile or +91...)
  let phone = '';
  const phoneMatch = working.match(/(?:\+91[\s-]?)?\b([6-9]\d{4}[\s-]?\d{5})\b/);
  if (phoneMatch) {
    const normalized = normalizeWhatsAppPhone(phoneMatch[0]);
    if (normalized) {
      phone = `+${normalized}`;
      working = working.replace(phoneMatch[0], ' , ');
      autoFixes.push('Normalized mobile number to +91');
    }
  }

  // 3. Survey / Khata / Gat / Plot number
  let surveyNumber = '';
  const surveyMatch = working.match(
    /\b(?:sy\.?\s*no\.?|survey\s*(?:no\.?|#)?|gat\s*no\.?|khata\s*no\.?|khasra\s*(?:no\.?)?|plot\s*(?:no\.?|#))\s*[:#-]?\s*([a-z0-9/-]+)/i
  );
  if (surveyMatch) {
    surveyNumber = surveyMatch[1].trim();
    working = working.replace(surveyMatch[0], ' , ');
  }

  // 4. Area (compound RTC or single Indian/metric unit)
  const area = extractArea(working);
  if (area.consumed) {
    working = working.replace(area.consumed, ' , ');
    if (!/\bha\b|hectare/i.test(area.rawAreaText)) {
      autoFixes.push(`Converted "${area.rawAreaText}" → ${area.hectares} ha`);
    }
  }

  // 5. Crop / commodity
  let cropType = '';
  for (const pat of CROP_PATTERNS) {
    const m = working.match(pat.match);
    if (m) {
      cropType = pat.label;
      working = working.replace(m[0], ' , ');
      break;
    }
  }

  // 6. Remaining text chunks -> Farmer Name & Village
  const fragments = working
    .replace(/\b(?:namaste|hello|hi|sir|madam|name|farmer|village|area|gps|location|crop|plot|estate|from|my|is|phone|mobile|mob)\s*[:=-]?\s*/gi, ' , ')
    .split(/[,;\n|]+/)
    .map((s) => s.replace(/^[\s.:-]+|[\s.:-]+$/g, '').trim())
    .filter((s) => s.length >= 2 && /[a-z]/i.test(s) && !/^https?:\/\//i.test(s));

  const farmerName = fragments[0] || '';
  const village = fragments[1] || '';

  const missingFields: string[] = [];
  if (!farmerName) missingFields.push('Farmer name');
  if (coords.lat === null || coords.lng === null) missingFields.push('GPS coordinates');
  if (area.hectares === null) missingFields.push('Land area');

  const confidence: SmartParsedFarmer['confidence'] =
    missingFields.length === 0
      ? 'high'
      : missingFields.length === 1 && farmerName
        ? 'medium'
        : 'low';

  return {
    rawText,
    farmerName,
    phone,
    village,
    surveyNumber,
    cropType,
    gpsLatitude: coords.lat,
    gpsLongitude: coords.lng,
    coordsSwapped: coords.swapped,
    coordsFromMapsUrl: coords.fromMapsUrl,
    landAreaHa: area.hectares,
    rawAreaText: area.rawAreaText,
    requiresPolygon: area.requiresPolygon,
    areaWarning: area.warning,
    confidence,
    missingFields,
    autoFixes,
  };
}

/**
 * Parse a multi-line WhatsApp dump (either one farmer per line, or one multi-line message).
 * Smartly chooses batch mode when >= 2 non-empty lines look like independent records.
 */
export function parseSmartFarmerBatch(rawInput: string): SmartParsedFarmer[] {
  const text = String(rawInput || '').trim();
  if (!text) return [];

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length <= 1) {
    return [parseSmartFarmerText(text)];
  }

  // If >= 2 lines each contain either a coordinate or an area unit, treat as batch (1 farmer per line)
  const independentCount = lines.filter(
    (l) =>
      extractCoordinatesFromText(l).lat !== null ||
      extractArea(l).hectares !== null
  ).length;

  if (independentCount >= 2) {
    return lines.map(parseSmartFarmerText);
  }

  // Otherwise treat the whole multi-line block as a single WhatsApp message from one farmer
  return [parseSmartFarmerText(text)];
}
