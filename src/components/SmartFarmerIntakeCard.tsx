'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle,
  GlobeHemisphereEast,
  MagicWand,
  MapPin,
  Microphone,
  Sparkle,
  StopCircle,
  Warning,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { parseSmartFarmerBatch, type SmartParsedFarmer } from '@/lib/smartFarmerParser';
import { buildWhatsAppDeepLink } from '@/lib/whatsappDeepLink';
import { playErrorThud, playScanComplete, playSuccessChime, playTap } from '@/lib/microFeedback';
import { SoundToggleButton } from '@/components/SoundToggleButton';
import { CelebrateBurst } from '@/components/CelebrateBurst';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

export interface IntakeFarmerRow {
  farmer_name: string;
  village: string;
  district: string;
  state: string;
  gps_latitude: string;
  gps_longitude: string;
  land_area_hectares: string;
  crop_type: string;
  certification: string;
}

interface SmartFarmerIntakeCardProps {
  onImportRows: (rows: IntakeFarmerRow[], sourceLabel: string) => void;
}

const VOICE_LANGS = [
  { code: 'en-IN', label: 'English (IN)' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
  { code: 'hi-IN', label: 'हिन्दी' },
  { code: 'ta-IN', label: 'தமிழ்' },
  { code: 'ml-IN', label: 'മലയാളം' },
] as const;

const SAMPLE_WHATSAPP = `Ramesh Gowda, Mudigere, 9845012345, 2 acres 20 guntas, Sy No 45/2, Arabica, https://www.google.com/maps?q=13.1361,75.6420
Meena Nair, Wayanad, 150 cents, Robusta, 76.1320, 11.6854
Suresh Shetty, Chikmagalur, 12 acres, Coffee, 13.3161, 75.7720`;

interface OcrExtractedResult {
  documentType?: string;
  ownerName?: string | null;
  surveyNumber?: string | null;
  village?: string | null;
  district?: string | null;
  state?: string | null;
  rawAreaText?: string | null;
  normalizedAreaHectares?: number | null;
  requiresPolygon?: boolean;
  areaWarning?: string;
  confidence?: 'high' | 'medium' | 'low';
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function computeReadinessPct(p: SmartParsedFarmer): number {
  let pts = 0;
  if (p.farmerName) pts += 20;
  if (p.village) pts += 10;
  if (p.landAreaHa !== null && p.landAreaHa > 0) pts += 25;
  if (p.gpsLatitude !== null && p.gpsLongitude !== null) pts += 30;
  if (p.surveyNumber) pts += 10;
  if (p.cropType) pts += 5;
  return Math.min(100, pts);
}

function buildSentinel2020Url(lat: number, lng: number): string {
  return `https://apps.sentinel-hub.com/eo-browser/?zoom=16&lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}&themeId=DEFAULT-THEME&fromTime=2020-10-01T00%3A00%3A00.000Z&toTime=2020-12-31T23%3A59%3A59.999Z&layerId=1_TRUE_COLOR`;
}

export function SmartFarmerIntakeCard({ onImportRows }: SmartFarmerIntakeCardProps) {
  const [tab, setTab] = useState<'whatsapp' | 'ocr'>('whatsapp');
  const [pasteText, setPasteText] = useState('');
  const [voiceLang, setVoiceLang] = useState<string>('en-IN');
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<OcrExtractedResult | null>(null);
  const [ocrFileName, setOcrFileName] = useState('');
  const [ocrCoords, setOcrCoords] = useState('');
  const [celebrate, setCelebrate] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const win = typeof window !== 'undefined' ? (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }) : null;
    if (!win || (!win.SpeechRecognition && !win.webkitSpeechRecognition)) {
      setVoiceSupported(false);
    }
    return () => {
      try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    };
  }, []);

  const parsedBatch = useMemo<SmartParsedFarmer[]>(() => {
    if (!pasteText.trim()) return [];
    return parseSmartFarmerBatch(pasteText);
  }, [pasteText]);

  const readyRows = parsedBatch.filter((p) => p.farmerName && p.landAreaHa !== null);
  const totalAutoFixes = parsedBatch.reduce((sum, p) => sum + p.autoFixes.length, 0);
  const estMinutesSaved = Math.max(1, parsedBatch.length * 3);

  const toggleVoice = useCallback(() => {
    if (listening) {
      try { recognitionRef.current?.stop(); } catch { /* ignore */ }
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      toast.error('Voice dictation requires Chrome, Edge, or Android browser.');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = voiceLang;
    rec.continuous = true;
    rec.interimResults = true;
    const baseText = pasteText.trim() ? `${pasteText.trim()}\n` : '';

    rec.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setPasteText(`${baseText}${transcript.trim()}`);
    };
    rec.onerror = (err) => {
      setListening(false);
      if (err.error !== 'no-speech') {
        toast.error(`Microphone error: ${err.error}`);
      }
    };
    rec.onend = () => setListening(false);

    recognitionRef.current = rec;
    setTab('whatsapp');
    setListening(true);
    playTap();
    rec.start();
    toast.success(`Listening in ${VOICE_LANGS.find((l) => l.code === voiceLang)?.label || voiceLang}… Speak farmer details`);
  }, [listening, pasteText, voiceLang]);

  const handleScanLandRecord = useCallback(async (file: File) => {
    setOcrError(null);
    setOcrResult(null);
    setOcrFileName(file.name || 'clipboard-rtc.png');
    setOcrLoading(true);
    setTab('ocr');
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });

      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const res = await fetch('/api/eudr/ocr-land-record', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type || 'image/jpeg',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not extract land record');
      }
      setOcrResult(json.extracted || null);
      playScanComplete();
      toast.success('Land record scanned — exact hectares verified');
    } catch (err) {
      playErrorThud();
      setOcrError(err instanceof Error ? err.message : 'OCR scan failed');
    } finally {
      setOcrLoading(false);
    }
  }, []);

  // Magic Clipboard Ctrl+V: pasting an RTC screenshot anywhere on the card auto-runs OCR!
  const handleCardPaste = useCallback((e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          toast.info('Screenshot detected — scanning RTC / 7-12 automatically…');
          void handleScanLandRecord(file);
          return;
        }
      }
    }
  }, [handleScanLandRecord]);

  const handlePushWhatsApp = () => {
    if (parsedBatch.length === 0) return;
    const rows: IntakeFarmerRow[] = parsedBatch.map((p) => ({
      farmer_name: p.farmerName,
      village: p.village,
      district: '',
      state: '',
      gps_latitude: p.gpsLatitude !== null ? String(p.gpsLatitude) : '',
      gps_longitude: p.gpsLongitude !== null ? String(p.gpsLongitude) : '',
      land_area_hectares: p.landAreaHa !== null ? String(p.landAreaHa) : '',
      crop_type: p.cropType,
      certification: p.surveyNumber ? `Sy.No ${p.surveyNumber}` : '',
    }));
    onImportRows(rows, 'Magic Intake Studio');
    playSuccessChime();
    setCelebrate(true);
    window.setTimeout(() => setCelebrate(false), 1800);
    toast.success(`Loaded ${rows.length} farm plot(s) into preview`);
  };

  const handlePushOcr = () => {
    if (!ocrResult) return;
    const coordParsed = ocrCoords.trim() ? parseSmartFarmerBatch(ocrCoords)[0] : null;
    const row: IntakeFarmerRow = {
      farmer_name: ocrResult.ownerName || '',
      village: ocrResult.village || '',
      district: ocrResult.district || '',
      state: ocrResult.state || '',
      gps_latitude: coordParsed?.gpsLatitude !== null && coordParsed?.gpsLatitude !== undefined ? String(coordParsed.gpsLatitude) : '',
      gps_longitude: coordParsed?.gpsLongitude !== null && coordParsed?.gpsLongitude !== undefined ? String(coordParsed.gpsLongitude) : '',
      land_area_hectares: ocrResult.normalizedAreaHectares ? String(ocrResult.normalizedAreaHectares) : '',
      crop_type: '',
      certification: ocrResult.surveyNumber ? `Sy.No ${ocrResult.surveyNumber}` : '',
    };
    onImportRows([row], `RTC OCR (${ocrFileName || 'Land Record'})`);
    toast.success('Land record added to preview — add GPS if missing');
  };

  return (
    <div
      onPaste={handleCardPaste}
      style={{
        background: 'linear-gradient(135deg, #ecf8f2 0%, #ffffff 50%, #f4fbf7 100%)',
        border: '1.5px solid #9ecab5',
        borderRadius: 16,
        padding: '18px 20px',
        boxShadow: '0 8px 26px rgba(15, 76, 58, 0.08)',
      }}
    >
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 11, background: 'linear-gradient(135deg, #0f4c3a 0%, #1a7a5c 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 3px 10px rgba(15,76,58,0.28)' }}>
            <MagicWand size={20} weight="duotone" />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 14.5, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              NatureXpress Magic Intake Studio
              <span style={{ fontSize: 9.5, fontWeight: 800, background: '#0f4c3a', color: '#fff', padding: '2px 7px', borderRadius: 99, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Voice · Paste · Screenshot
              </span>
            </p>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#475569' }}>
              <strong>Speak</strong> in 5 Indian languages, <strong>paste</strong> WhatsApp/Maps links, or press <strong>Ctrl+V</strong> with an RTC screenshot
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <SoundToggleButton />
          <div style={{ display: 'flex', gap: 5, background: '#e8f1ec', padding: 3, borderRadius: 10 }}>
          <button
            type="button"
            onClick={() => setTab('whatsapp')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 11px',
              borderRadius: 8, border: 'none', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
              background: tab === 'whatsapp' ? '#fff' : 'transparent',
              color: tab === 'whatsapp' ? '#0f4c3a' : '#475569',
              boxShadow: tab === 'whatsapp' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            <WhatsappLogo size={14} weight="fill" /> Voice / WhatsApp
          </button>
          <button
            type="button"
            onClick={() => { setTab('ocr'); playTap(); }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 11px',
              borderRadius: 8, border: 'none', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
              background: tab === 'ocr' ? '#fff' : 'transparent',
              color: tab === 'ocr' ? '#0f4c3a' : '#475569',
              boxShadow: tab === 'ocr' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            <Camera size={14} weight="duotone" /> RTC / 7-12 Scan
          </button>
        </div>
        </div>
      </div>

      <CelebrateBurst active={celebrate} />

      {tab === 'whatsapp' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {/* Voice-to-Farm Control Bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '8px 10px', borderRadius: 10, background: listening ? '#fef2f2' : '#f4faf6', border: `1px solid ${listening ? '#fca5a5' : '#d2e6dc'}` }}>
            <button
              type="button"
              onClick={toggleVoice}
              disabled={!voiceSupported}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '6px 12px', borderRadius: 8, border: 'none',
                background: listening ? '#dc2626' : '#0f4c3a', color: '#fff',
                fontSize: 12, fontWeight: 700, cursor: voiceSupported ? 'pointer' : 'not-allowed',
                opacity: voiceSupported ? 1 : 0.5, fontFamily: 'inherit',
              }}
            >
              {listening ? <StopCircle size={15} weight="fill" /> : <Microphone size={15} weight="fill" />}
              {listening ? 'Stop Listening' : 'Speak Farm Details'}
            </button>
            <select
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value)}
              style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid #cbd5e1', background: '#fff', fontSize: 11.5, fontWeight: 600, color: '#0f172a', fontFamily: 'inherit' }}
            >
              {VOICE_LANGS.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
            <span style={{ fontSize: 11, color: listening ? '#b91c1c' : '#475569' }}>
              {listening
                ? '● Live… try: "Ramesh Gowda, Mudigere, two acres twenty guntas, Arabica coffee"'
                : 'Tip: Ctrl+V an RTC screenshot anywhere here to auto-scan it'}
            </span>
          </div>

          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={4}
            placeholder={'Speak above or paste 1–50 lines from WhatsApp / Google Maps:\nRamesh Gowda, Mudigere, 9845012345, 2 acres 20 guntas, Sy No 45/2, Arabica, https://www.google.com/maps?q=13.1361,75.6420'}
            style={{
              width: '100%', boxSizing: 'border-box', padding: '11px 13px',
              borderRadius: 10, border: '1.5px solid #cbd5e1', background: '#fff',
              fontSize: 12.5, lineHeight: 1.5, color: '#0f172a', fontFamily: 'inherit',
              resize: 'vertical', outline: 'none',
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => { setPasteText(SAMPLE_WHATSAPP); playTap(); }}
                className="nx-btn-press"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  padding: '6px 11px', borderRadius: 8, border: '1px solid #cbd5e1',
                  background: '#fff', fontSize: 11.5, fontWeight: 600, color: '#0f4c3a',
                  cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                <Sparkle size={13} weight="fill" /> Try 3-farmer live demo
              </button>
              {parsedBatch.length > 0 && (
                <span style={{ fontSize: 11, color: '#0f4c3a', fontWeight: 600 }}>
                  {parsedBatch.length} parsed · {totalAutoFixes} auto-fix{totalAutoFixes === 1 ? '' : 'es'} · ~{estMinutesSaved} min saved
                </span>
              )}
            </div>

            {parsedBatch.length > 0 && (
              <button
                type="button"
                onClick={handlePushWhatsApp}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '8px 16px', borderRadius: 9, border: 'none',
                  background: '#0f4c3a', color: '#fff', fontSize: 12.5, fontWeight: 700,
                  cursor: 'pointer', fontFamily: 'inherit',
                  boxShadow: '0 2px 10px rgba(15,76,58,0.22)',
                }}
              >
                <CheckCircle size={15} weight="fill" />
                Load {parsedBatch.length} Plot{parsedBatch.length > 1 ? 's' : ''} ({readyRows.length} ready)
              </button>
            )}
          </div>

          {parsedBatch.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 10 }}>
              {parsedBatch.map((p, idx) => {
                const readiness = computeReadinessPct(p);
                const missingText = p.missingFields.length > 0 ? p.missingFields.join(', ') : 'Confirmation & RTC photo';
                const waConfirmUrl = buildWhatsAppDeepLink({
                  phone: p.phone || null,
                  text: `Namaste ${p.farmerName || 'Farmer'}, please confirm your farm plot details for EUDR export verification${p.village ? ` (${p.village})` : ''}${p.landAreaHa ? ` — ${p.landAreaHa} ha` : ''}. Please reply with: ${missingText}.`,
                });
                return (
                  <div
                    key={idx}
                    style={{
                      background: '#fff', border: '1px solid #d4e6dc', borderRadius: 12,
                      padding: '11px 13px', display: 'flex', flexDirection: 'column', gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {p.farmerName || 'Unnamed Plot'}
                      </span>
                      <span style={{ fontSize: 10, fontWeight: 800, color: readiness >= 80 ? '#166534' : readiness >= 50 ? '#92400e' : '#991b1b', flexShrink: 0 }}>
                        {readiness}% ready
                      </span>
                    </div>

                    {/* Live EUDR Readiness Bar */}
                    <div style={{ height: 4, borderRadius: 99, background: '#eef2f0', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${readiness}%`, background: readiness >= 80 ? '#16a34a' : readiness >= 50 ? '#d97706' : '#dc2626', transition: 'width 0.25s ease' }} />
                    </div>

                    <div style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexWrap: 'wrap', gap: '3px 9px' }}>
                      {p.village && <span>{p.village}</span>}
                      {p.landAreaHa !== null && <span style={{ fontWeight: 700, color: '#0f4c3a' }}>{p.landAreaHa} ha</span>}
                      {p.cropType && <span>{p.cropType}</span>}
                      {p.surveyNumber && <span>Sy #{p.surveyNumber}</span>}
                      {p.phone && <span>{p.phone}</span>}
                    </div>

                    {p.gpsLatitude !== null && p.gpsLongitude !== null && (
                      <div style={{ fontSize: 11, color: '#0f4c3a', display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                        <MapPin size={12} weight="fill" />
                        <span>{p.gpsLatitude.toFixed(5)}, {p.gpsLongitude.toFixed(5)}</span>
                        {p.coordsFromMapsUrl && <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '0 5px', borderRadius: 4, fontSize: 9.5, fontWeight: 700 }}>Maps URL</span>}
                        {p.coordsSwapped && <span style={{ background: '#fef3c7', color: '#92400e', padding: '0 5px', borderRadius: 4, fontSize: 9.5, fontWeight: 700 }}>Auto-Swapped</span>}
                      </div>
                    )}

                    {(p.requiresPolygon || p.missingFields.length > 0) && (
                      <div style={{ fontSize: 10.5, color: '#b45309', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Warning size={12} weight="fill" />
                        {p.requiresPolygon
                          ? 'Over 4 ha — polygon required after import'
                          : `Missing: ${p.missingFields.join(', ')}`}
                      </div>
                    )}

                    {/* Per-Plot 1-Tap Actions */}
                    <div style={{ display: 'flex', gap: 6, marginTop: 2, paddingTop: 6, borderTop: '1px solid #f1f5f9', flexWrap: 'wrap' }}>
                      {p.gpsLatitude !== null && p.gpsLongitude !== null && (
                        <a
                          href={buildSentinel2020Url(p.gpsLatitude, p.gpsLongitude)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, fontWeight: 700, color: '#0369a1', background: '#f0f9ff', padding: '3px 8px', borderRadius: 6, textDecoration: 'none', border: '1px solid #bae6fd' }}
                        >
                          <GlobeHemisphereEast size={12} weight="duotone" /> 2020 Satellite Check
                        </a>
                      )}
                      <a
                        href={waConfirmUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, fontWeight: 700, color: '#166534', background: '#f0fdf4', padding: '3px 8px', borderRadius: 6, textDecoration: 'none', border: '1px solid #bbf7d0' }}
                      >
                        <WhatsappLogo size={12} weight="fill" /> Ask Farmer
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,.pdf"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleScanLandRecord(f);
            }}
          />
          <button
            type="button"
            disabled={ocrLoading}
            onClick={() => fileRef.current?.click()}
            style={{
              padding: '22px 16px', borderRadius: 12,
              border: '1.5px dashed #8ab8a3', background: '#fff',
              cursor: ocrLoading ? 'wait' : 'pointer', fontFamily: 'inherit',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
            }}
          >
            <Camera size={26} weight="duotone" color="#0f4c3a" />
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
              {ocrLoading ? 'Scanning land record with AI + exact unit math…' : 'Drop, upload, or press Ctrl+V with an RTC / 7-12 / Pahani photo'}
            </span>
            <span style={{ fontSize: 11.5, color: '#64748b' }}>
              Extracts owner, survey number, village, district &amp; deterministically converts acres/guntas/cents to hectares
            </span>
          </button>

          {ocrError && (
            <div style={{ fontSize: 12, color: '#991b1b', background: '#fef2f2', border: '1px solid #fecaca', padding: '9px 12px', borderRadius: 9 }}>
              {ocrError}
            </div>
          )}

          {ocrResult && (
            <div style={{ background: '#fff', border: '1px solid #b7d7c8', borderRadius: 12, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, fontSize: 12 }}>
                <div><span style={{ color: '#64748b', display: 'block', fontSize: 10.5 }}>Owner Name</span><strong>{ocrResult.ownerName || '—'}</strong></div>
                <div><span style={{ color: '#64748b', display: 'block', fontSize: 10.5 }}>Survey / Plot No.</span><strong>{ocrResult.surveyNumber || '—'}</strong></div>
                <div><span style={{ color: '#64748b', display: 'block', fontSize: 10.5 }}>Village / District</span><strong>{[ocrResult.village, ocrResult.district].filter(Boolean).join(', ') || '—'}</strong></div>
                <div><span style={{ color: '#64748b', display: 'block', fontSize: 10.5 }}>Area ({ocrResult.rawAreaText || 'ha'})</span><strong style={{ color: '#0f4c3a' }}>{ocrResult.normalizedAreaHectares ? `${ocrResult.normalizedAreaHectares} ha` : '—'}</strong></div>
              </div>
              <input
                value={ocrCoords}
                onChange={(e) => setOcrCoords(e.target.value)}
                placeholder="Optional: paste GPS pin or Google Maps link (e.g. https://www.google.com/maps?q=13.1361,75.6420)"
                style={{ width: '100%', boxSizing: 'border-box', padding: '8px 11px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, fontFamily: 'inherit' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: 11, color: '#475569' }}>
                  Confidence: <strong>{ocrResult.confidence || 'medium'}</strong>
                  {ocrResult.requiresPolygon ? ' · >4 ha polygon required' : ''}
                  {ocrResult.areaWarning ? ` · ${ocrResult.areaWarning}` : ''}
                </span>
                <button
                  type="button"
                  onClick={handlePushOcr}
                  style={{
                    padding: '7px 14px', borderRadius: 8, border: 'none',
                    background: '#0f4c3a', color: '#fff', fontSize: 12, fontWeight: 700,
                    cursor: 'pointer', fontFamily: 'inherit',
                  }}
                >
                  Add to Import Preview
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
