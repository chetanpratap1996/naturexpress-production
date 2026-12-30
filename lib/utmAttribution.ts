// lib/utmAttribution.ts — Lightweight privacy-safe UTM capture for the Passport viral loop
// Stores anonymous campaign/channel params in sessionStorage (zero cookies, zero PII).

export interface StoredAttribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  hs?: string;
  captured_at?: string;
}

const STORAGE_KEY = 'nx_eudr_attribution';

function sanitizeTag(raw: string | null, maxLen = 64): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen);
  return cleaned || undefined;
}

function sanitizeHs(raw: string | null): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[^0-9]/g, '').slice(0, 8);
  return cleaned.length >= 2 ? cleaned : undefined;
}

/**
 * Capture UTM + HS params from the current URL into sessionStorage.
 * Only overwrites if the current URL carries at least one UTM parameter.
 */
export function captureAttributionFromUrl(): StoredAttribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const utm_source = sanitizeTag(params.get('utm_source'));
    const utm_medium = sanitizeTag(params.get('utm_medium'));
    const utm_campaign = sanitizeTag(params.get('utm_campaign'));
    const hs = sanitizeHs(params.get('hs'));

    if (!utm_source && !utm_medium && !utm_campaign && !hs) {
      return getStoredAttribution();
    }

    const payload: StoredAttribution = {
      ...(utm_source ? { utm_source } : {}),
      ...(utm_medium ? { utm_medium } : {}),
      ...(utm_campaign ? { utm_campaign } : {}),
      ...(hs ? { hs } : {}),
      captured_at: new Date().toISOString(),
    };
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return payload;
  } catch {
    return null;
  }
}

export function getStoredAttribution(): StoredAttribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAttribution;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      utm_source: sanitizeTag(parsed.utm_source ?? null),
      utm_medium: sanitizeTag(parsed.utm_medium ?? null),
      utm_campaign: sanitizeTag(parsed.utm_campaign ?? null),
      hs: sanitizeHs(parsed.hs ?? null),
      captured_at: typeof parsed.captured_at === 'string' ? parsed.captured_at.slice(0, 32) : undefined,
    };
  } catch {
    return null;
  }
}
