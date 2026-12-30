/**
 * lib/importMappingMemory.ts
 * #8 Automation: Remembers Excel/CSV column-header mappings per user/format
 * in localStorage so repeat uploads from the same supplier/cooperative auto-map.
 */

const STORAGE_KEY = 'nx_import_mapping_memory_v1';
const MAX_TEMPLATES = 20;

interface MappingTemplate {
  signature: string;
  mapping: Record<string, string>;
  savedAt: string;
}

export function buildHeaderSignature(headers: string[]): string {
  return headers
    .map((h) => h.trim().toLowerCase().replace(/\s+/g, ' '))
    .filter(Boolean)
    .sort()
    .join('|');
}

function readTemplates(): MappingTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadSavedMapping(headers: string[]): Record<string, string> | null {
  const sig = buildHeaderSignature(headers);
  if (!sig) return null;
  const templates = readTemplates();
  const hit = templates.find((t) => t.signature === sig);
  if (!hit || !hit.mapping) return null;

  // Keep only columns that actually exist in the current file
  const headerSet = new Set(headers);
  const filtered: Record<string, string> = {};
  for (const [dbCol, fileCol] of Object.entries(hit.mapping)) {
    if (fileCol && headerSet.has(fileCol)) {
      filtered[dbCol] = fileCol;
    }
  }
  return Object.keys(filtered).length > 0 ? filtered : null;
}

export function saveMappingTemplate(headers: string[], mapping: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  const sig = buildHeaderSignature(headers);
  if (!sig) return;
  try {
    const existing = readTemplates().filter((t) => t.signature !== sig);
    const next: MappingTemplate[] = [
      { signature: sig, mapping, savedAt: new Date().toISOString() },
      ...existing,
    ].slice(0, MAX_TEMPLATES);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
