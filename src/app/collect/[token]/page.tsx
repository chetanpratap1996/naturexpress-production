'use client';

import React, { use, useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle,
  LockKey,
  MapPin,
  Microphone,
  StopCircle,
  WarningCircle,
} from '@phosphor-icons/react';
import { parseSmartFarmerText } from '@/lib/smartFarmerParser';
import { playErrorThud, playScanComplete, playTap } from '@/lib/microFeedback';
import { buildWhatsAppDeepLink } from '@/lib/whatsappDeepLink';
import { CelebrateBurst } from '@/components/CelebrateBurst';

type LangCode = 'en' | 'kn' | 'hi' | 'ta' | 'ml';

const COPY: Record<
  LangCode,
  {
    speechLang: string;
    label: string;
    title: string;
    privacy: string;
    bigBtnIdle: string;
    bigBtnStop: string;
    speakHint: string;
    gpsLoading: string;
    gpsCaptured: string;
    gpsRetry: string;
    nameLbl: string;
    villageLbl: string;
    areaLbl: string;
    submit: string;
    submitting: string;
    doneTitle: string;
    doneSub: string;
    addAnother: string;
  }
> = {
  en: {
    speechLang: 'en-IN',
    label: 'English',
    title: 'Share Your Farm Details',
    privacy: 'Used only for EU export verification — never for tax.',
    bigBtnIdle: 'Tap, Speak & Share Farm Pin',
    bigBtnStop: 'Done Speaking — Tap to Stop',
    speakHint: 'Say your Name, Village & Area (e.g. "Ramesh, Mudigere, 2 acres 20 guntas")',
    gpsLoading: 'Finding your exact farm GPS…',
    gpsCaptured: 'Farm GPS Locked',
    gpsRetry: 'Capture GPS Again',
    nameLbl: 'Farmer Name',
    villageLbl: 'Village / Estate',
    areaLbl: 'Farm Area (Hectares)',
    submit: 'Submit Farm Details ✓',
    submitting: 'Saving safely…',
    doneTitle: 'Thank You! Farm Recorded',
    doneSub: 'Your details & GPS pin were sent directly to your exporter.',
    addAnother: 'Add Another Plot',
  },
  kn: {
    speechLang: 'kn-IN',
    label: 'ಕನ್ನಡ',
    title: 'ನಿಮ್ಮ ತೋಟದ ಮಾಹಿತಿ ಹಂಚಿಕೊಳ್ಳಿ',
    privacy: 'EU ರಫ್ತು ಪರಿಶೀಲನೆಗೆ ಮಾತ್ರ — ತೆರಿಗೆ ಉದ್ದೇಶಕ್ಕಲ್ಲ.',
    bigBtnIdle: 'ಒತ್ತಿ, ಮಾತನಾಡಿ & GPS ಕಳುಹಿಸಿ',
    bigBtnStop: 'ಮಾತನಾಡಿ ಮುಗಿಯಿತು — ನಿಲ್ಲಿಸಿ',
    speakHint: 'ನಿಮ್ಮ ಹೆಸರು, ಊರು ಮತ್ತು ವಿಸ್ತೀರ್ಣ ಹೇಳಿ',
    gpsLoading: 'ತೋಟದ GPS ಪಡೆಯಲಾಗುತ್ತಿದೆ…',
    gpsCaptured: 'ತೋಟದ GPS ಲಾಕ್ ಆಗಿದೆ',
    gpsRetry: 'ಮತ್ತೆ GPS ಪಡೆಯಿರಿ',
    nameLbl: 'ರೈತರ ಹೆಸರು',
    villageLbl: 'ಊರು / ತೋಟ',
    areaLbl: 'ವಿಸ್ತೀರ್ಣ (ಹೆಕ್ಟೇರ್)',
    submit: 'ಮಾಹಿತಿ ಸಲ್ಲಿಸಿ ✓',
    submitting: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ…',
    doneTitle: 'ಧನ್ಯವಾದಗಳು! ಮಾಹಿತಿ ದಾಖಲಾಗಿದೆ',
    doneSub: 'ನಿಮ್ಮ ತೋಟದ ಮಾಹಿತಿ ಮತ್ತು GPS ರಫ್ತುದಾರರಿಗೆ ತಲುಪಿದೆ.',
    addAnother: 'ಮತ್ತೊಂದು ತೋಟ ಸೇರಿಸಿ',
  },
  hi: {
    speechLang: 'hi-IN',
    label: 'हिन्दी',
    title: 'अपने खेत की जानकारी भेजें',
    privacy: 'केवल EU निर्यात सत्यापन के लिए — टैक्स के लिए नहीं।',
    bigBtnIdle: 'दबाएं, बोलें और GPS भेजें',
    bigBtnStop: 'बोलना पूरा हुआ — रोकें',
    speakHint: 'अपना नाम, गांव और खेत का क्षेत्रफल बोलें',
    gpsLoading: 'खेत का GPS खोजा जा रहा है…',
    gpsCaptured: 'खेत का GPS लॉक हो गया',
    gpsRetry: 'फिर से GPS लें',
    nameLbl: 'किसान का नाम',
    villageLbl: 'गांव / एस्टेट',
    areaLbl: 'क्षेत्रफल (हेक्टेयर)',
    submit: 'जानकारी जमा करें ✓',
    submitting: 'सहेजा जा रहा है…',
    doneTitle: 'धन्यवाद! खेत दर्ज हो गया',
    doneSub: 'आपकी जानकारी और GPS सीधे निर्यातक को मिल गई है।',
    addAnother: 'एक और खेत जोड़ें',
  },
  ta: {
    speechLang: 'ta-IN',
    label: 'தமிழ்',
    title: 'உங்கள் பண்ணை விவரங்களை பகிரவும்',
    privacy: 'EU ஏற்றுமதி சரிபார்ப்பிற்கு மட்டுமே — வரிக்காக அல்ல.',
    bigBtnIdle: 'அழுத்தி, பேசி & GPS அனுப்பவும்',
    bigBtnStop: 'பேசி முடித்துவிட்டேன் — நிறுத்தவும்',
    speakHint: 'உங்கள் பெயர், கிராமம் மற்றும் நில அளவைச் சொல்லுங்கள்',
    gpsLoading: 'பண்ணை GPS கண்டறியப்படுகிறது…',
    gpsCaptured: 'பண்ணை GPS பதிவானது',
    gpsRetry: 'மீண்டும் GPS எடுக்கவும்',
    nameLbl: 'விவசாயி பெயர்',
    villageLbl: 'கிராமம் / தோட்டம்',
    areaLbl: 'பரப்பளவு (ஹெக்டேர்)',
    submit: 'விவரங்களை சமர்ப்பிக்கவும் ✓',
    submitting: 'சேமிக்கப்படுகிறது…',
    doneTitle: 'நன்றி! பண்ணை பதிவானது',
    doneSub: 'உங்கள் விவரங்கள் நேரடியாக ஏற்றுமதியாளருக்கு சென்றுவிட்டது.',
    addAnother: 'மற்றொரு நிலம் சேர்க்கவும்',
  },
  ml: {
    speechLang: 'ml-IN',
    label: 'മലയാളം',
    title: 'കൃഷിയിട വിവരങ്ങൾ പങ്കിടുക',
    privacy: 'EU കയറ്റുമതി പരിശോധനയ്ക്ക് മാത്രം — നികുതി ആവശ്യത്തിനല്ല.',
    bigBtnIdle: 'അമർത്തുക, സംസാരിക്കുക & GPS അയക്കുക',
    bigBtnStop: 'സംസാരിച്ചു കഴിഞ്ഞു — നിർത്തുക',
    speakHint: 'പേര്, സ്ഥലം, വിസ്തീർണ്ണം എന്നിവ പറയുക',
    gpsLoading: 'കൃഷിയിട GPS കണ്ടെത്തുന്നു…',
    gpsCaptured: 'GPS ലോക്ക് ചെയ്തു',
    gpsRetry: 'വീണ്ടും GPS എടുക്കുക',
    nameLbl: 'കർഷകന്റെ പേര്',
    villageLbl: 'സ്ഥലം / എസ്റ്റേറ്റ്',
    areaLbl: 'വിസ്തീർണ്ണം (ഹെക്ടർ)',
    submit: 'വിവരങ്ങൾ സമർപ്പിക്കുക ✓',
    submitting: 'സേവ് ചെയ്യുന്നു…',
    doneTitle: 'നന്ദി! കൃഷിയിടം രേഖപ്പെടുത്തി',
    doneSub: 'നിങ്ങളുടെ വിവരങ്ങൾ കയറ്റുമതിക്കാരന് ലഭിച്ചു.',
    addAnother: 'മറ്റൊരു കൃഷിയിടം ചേർക്കുക',
  },
};

interface SpeechRecInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function PublicVoiceCollectPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [lang, setLang] = useState<LangCode>('en');
  const t = COPY[lang];

  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [shipmentName, setShipmentName] = useState('');
  const [productType, setProductType] = useState('');

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [farmerName, setFarmerName] = useState('');
  const [village, setVillage] = useState('');
  const [landAreaHa, setLandAreaHa] = useState('');
  const [gpsLat, setGpsLat] = useState<number | null>(null);
  const [gpsLng, setGpsLng] = useState<number | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [doneData, setDoneData] = useState<{ farmer_name: string; village?: string | null; gps_latitude: number; gps_longitude: number } | null>(null);

  const recRef = useRef<SpeechRecInstance | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/collect/${encodeURIComponent(token)}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || 'Invalid or expired link');
        if (active) {
          setShipmentName(json.shipmentName || 'Export Shipment');
          setProductType(json.productType || '');
        }
      })
      .catch((e) => {
        if (active) setMetaError(e instanceof Error ? e.message : 'Invalid link');
      })
      .finally(() => {
        if (active) setMetaLoading(false);
      });
    return () => {
      active = false;
      try { recRef.current?.stop(); } catch { /* ignore */ }
    };
  }, [token]);

  const captureGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('GPS is not available on this device.');
      return;
    }
    setGpsBusy(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLat(Math.round(pos.coords.latitude * 1_000_000) / 1_000_000);
        setGpsLng(Math.round(pos.coords.longitude * 1_000_000) / 1_000_000);
        setGpsAccuracy(Math.round(pos.coords.accuracy));
        setGpsBusy(false);
      },
      () => {
        setGpsBusy(false);
        setGpsError('Could not read GPS. Please enable Location permission and stand outdoors.');
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 }
    );
  }, []);

  const handleBigGreenButton = useCallback(() => {
    if (listening) {
      try { recRef.current?.stop(); } catch { /* ignore */ }
      setListening(false);
      return;
    }

    // Simultaneously lock GPS pin on tap!
    if (gpsLat === null || gpsLng === null) {
      captureGps();
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecInstance;
      webkitSpeechRecognition?: new () => SpeechRecInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      return; // GPS was still triggered; user can type details below
    }

    const rec = new SpeechRec();
    rec.lang = t.speechLang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let text = '';
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
      }
      const clean = text.trim();
      setTranscript(clean);
      const parsed = parseSmartFarmerText(clean);
      if (parsed.farmerName) setFarmerName(parsed.farmerName);
      if (parsed.village) setVillage(parsed.village);
      if (parsed.landAreaHa !== null) setLandAreaHa(String(parsed.landAreaHa));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);

    recRef.current = rec;
    setListening(true);
    playTap();
    rec.start();
  }, [captureGps, gpsLat, gpsLng, listening, t.speechLang]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!farmerName.trim()) {
      setSubmitError('Please speak or enter your name.');
      return;
    }
    if (gpsLat === null || gpsLng === null) {
      setSubmitError('Please tap the green button or GPS button to capture your farm location.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/collect/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmerName: farmerName.trim(),
          village: village.trim(),
          landAreaHa: landAreaHa.trim() ? Number(landAreaHa) : null,
          cropType: productType || undefined,
          gpsLatitude: gpsLat,
          gpsLongitude: gpsLng,
          spokenTranscript: transcript || undefined,
          consentPrivacy: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not submit details');
      playScanComplete();
      setDoneData(json.farmer);
    } catch (err) {
      playErrorThud();
      setSubmitError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (metaLoading) {
    return (
      <div style={{ minHeight: '100dvh', background: '#f2f7f4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui, sans-serif' }}>
        <p style={{ color: '#0f4c3a', fontWeight: 700 }}>Loading secure farm link…</p>
      </div>
    );
  }

  if (metaError) {
    return (
      <div style={{ minHeight: '100dvh', background: '#f2f7f4', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ maxWidth: 420, width: '100%', background: '#fff', borderRadius: 18, padding: 28, textAlign: 'center', border: '1px solid #fecaca' }}>
          <WarningCircle size={44} weight="duotone" color="#dc2626" style={{ margin: '0 auto 10px' }} />
          <h1 style={{ fontSize: 18, margin: '0 0 8px', color: '#0f172a' }}>Link Unavailable</h1>
          <p style={{ fontSize: 14, color: '#64748b', margin: 0 }}>{metaError}</p>
        </div>
      </div>
    );
  }

  if (doneData) {
    return (
      <div style={{ minHeight: '100dvh', background: 'linear-gradient(180deg, #0f4c3a 0%, #166a50 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, fontFamily: 'system-ui, sans-serif' }}>
        <CelebrateBurst active={true} />
        <div style={{ maxWidth: 420, width: '100%', background: '#fff', borderRadius: 24, padding: '32px 24px', textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
          <CheckCircle size={60} weight="fill" color="#16a34a" className="nx-check-pop" style={{ margin: '0 auto 12px' }} />
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>{t.doneTitle}</h1>
          <p style={{ fontSize: 14, color: '#475569', margin: '0 0 18px' }}>{t.doneSub}</p>
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 14, padding: 14, fontSize: 13.5, color: '#14532d', textAlign: 'left', marginBottom: 20 }}>
            <div><strong>{doneData.farmer_name}</strong>{doneData.village ? ` · ${doneData.village}` : ''}</div>
            <div style={{ fontSize: 12, marginTop: 4 }}>📍 {doneData.gps_latitude.toFixed(5)}, {doneData.gps_longitude.toFixed(5)}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              setDoneData(null);
              setFarmerName('');
              setVillage('');
              setLandAreaHa('');
              setTranscript('');
              setGpsLat(null);
              setGpsLng(null);
            }}
            style={{ width: '100%', padding: 14, borderRadius: 12, border: 'none', background: '#0f4c3a', color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}
          >
            {t.addAnother}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100dvh', background: 'linear-gradient(180deg, #ecf7f1 0%, #f7f7f4 45%)', padding: 'calc(18px + env(safe-area-inset-top, 0px)) 14px calc(40px + env(safe-area-inset-bottom, 0px))', fontFamily: "'Inter', system-ui, sans-serif" }}>
      <div style={{ maxWidth: 460, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Language Pills */}
        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
          {(Object.keys(COPY) as LangCode[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => { setLang(code); playTap(); }}
              style={{
                padding: '6px 12px', borderRadius: 99, fontSize: 12.5, fontWeight: 700, cursor: 'pointer',
                border: lang === code ? '1.5px solid #0f4c3a' : '1px solid #cbd5e1',
                background: lang === code ? '#0f4c3a' : '#fff',
                color: lang === code ? '#fff' : '#334155',
              }}
            >
              {COPY[code].label}
            </button>
          ))}
        </div>

        {/* Main Card */}
        <div style={{ background: '#fff', borderRadius: 22, padding: '22px 18px', boxShadow: '0 10px 30px rgba(15, 76, 58, 0.09)', border: '1px solid #dce8e2' }}>
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#0f4c3a', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              NatureXpress · {shipmentName}
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '4px 0 6px' }}>{t.title}</h1>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#166534', background: '#f0fdf4', padding: '4px 10px', borderRadius: 99, border: '1px solid #bbf7d0' }}>
              <LockKey size={13} weight="fill" /> {t.privacy}
            </div>
          </div>

          {/* ONE BIG GREEN BUTTON */}
          <button
            type="button"
            onClick={handleBigGreenButton}
            className={`nx-btn-press${listening ? '' : ' nx-glow-pulse'}`}
            style={{
              width: '100%',
              padding: '22px 16px',
              borderRadius: 18,
              border: 'none',
              background: listening
                ? 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)'
                : 'linear-gradient(135deg, #0f4c3a 0%, #15803d 100%)',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
              boxShadow: listening
                ? '0 8px 26px rgba(220,38,38,0.35)'
                : '0 10px 28px rgba(15,76,58,0.32)',
            }}
          >
            {listening ? <StopCircle size={42} weight="fill" /> : <Microphone size={42} weight="fill" />}
            <span style={{ fontSize: 18, fontWeight: 800 }}>{listening ? t.bigBtnStop : t.bigBtnIdle}</span>
            <span style={{ fontSize: 12, opacity: 0.92 }}>{t.speakHint}</span>
          </button>

          {transcript && (
            <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 12, background: '#f4faf6', border: '1px solid #cce3d7', fontSize: 13, color: '#0f172a' }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: '#0f4c3a', display: 'block', marginBottom: 2 }}>Heard:</span>
              &ldquo;{transcript}&rdquo;
            </div>
          )}

          {/* GPS Status Pill */}
          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '10px 12px', borderRadius: 12, background: gpsLat !== null ? '#f0fdf4' : '#f8fafc', border: `1px solid ${gpsLat !== null ? '#bbf7d0' : '#e2e8f0'}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, color: gpsLat !== null ? '#166534' : '#475569', fontWeight: 600 }}>
              <MapPin size={18} weight="fill" color={gpsLat !== null ? '#16a34a' : '#64748b'} />
              {gpsBusy
                ? t.gpsLoading
                : gpsLat !== null && gpsLng !== null
                  ? `${t.gpsCaptured}: ${gpsLat.toFixed(4)}, ${gpsLng.toFixed(4)}${gpsAccuracy ? ` (±${gpsAccuracy}m)` : ''}`
                  : 'GPS not captured yet'}
            </div>
            <button
              type="button"
              onClick={captureGps}
              style={{ fontSize: 11.5, fontWeight: 700, color: '#0f4c3a', background: '#fff', border: '1px solid #cbd5e1', borderRadius: 8, padding: '5px 10px', cursor: 'pointer', flexShrink: 0 }}
            >
              {gpsLat !== null ? t.gpsRetry : 'Get GPS'}
            </button>
          </div>
          {gpsError && <p style={{ fontSize: 12, color: '#b91c1c', margin: '6px 2px 0' }}>{gpsError}</p>}

          {/* Editable Confirmation Form */}
          <form onSubmit={handleSubmit} style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>{t.nameLbl} *</label>
              <input
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                required
                placeholder="e.g. Ramesh Gowda"
                style={{ width: '100%', boxSizing: 'border-box', padding: '12px 13px', borderRadius: 11, border: '1.5px solid #cbd5e1', fontSize: 15, fontFamily: 'inherit' }}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>{t.villageLbl}</label>
                <input
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="Mudigere"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '12px 13px', borderRadius: 11, border: '1.5px solid #cbd5e1', fontSize: 15, fontFamily: 'inherit' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>{t.areaLbl}</label>
                <input
                  value={landAreaHa}
                  onChange={(e) => setLandAreaHa(e.target.value)}
                  inputMode="decimal"
                  placeholder="1.5"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '12px 13px', borderRadius: 11, border: '1.5px solid #cbd5e1', fontSize: 15, fontFamily: 'inherit' }}
                />
              </div>
            </div>

            {submitError && (
              <div style={{ fontSize: 12.5, color: '#991b1b', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '9px 12px' }}>
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{
                marginTop: 4, width: '100%', padding: '15px 16px', borderRadius: 13, border: 'none',
                background: submitting ? '#64748b' : '#0f4c3a', color: '#fff',
                fontSize: 16, fontWeight: 800, cursor: submitting ? 'wait' : 'pointer',
              }}
            >
              {submitting ? t.submitting : t.submit}
            </button>
          </form>

          {/* Cascading Multi-Tier Origin Forward Link (Tier-1 -> Tier-2 -> Farmer) */}
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px dashed #cbd5e1', textAlign: 'center' }}>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: '#475569', fontWeight: 600 }}>
              Did you buy this lot from another farmer or aggregator?
            </p>
            <a
              href={buildWhatsAppDeepLink({
                text: `Namaste! For EU export verification${shipmentName ? ` (${shipmentName})` : ''}, please stand on your farm and tap this secure link to speak your name & share your GPS pin (no login needed):\n\n${typeof window !== 'undefined' ? window.location.href : ''}`,
              })}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playTap()}
              style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                width: '100%', boxSizing: 'border-box', padding: '11px 14px', borderRadius: 11,
                border: '1.5px solid #86efac', background: '#f0fdf4', color: '#166534',
                fontSize: 13, fontWeight: 700, textDecoration: 'none',
              }}
            >
              Forward This Link to Farmer / Supplier on WhatsApp →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
