'use client';

import { use, useEffect, useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import {
  CheckCircle,
  Warning,
  MapPin,
  DownloadSimple,
  ShareNetwork,
  ShieldCheck,
  CurrencyInr,
  Plant,
  Bank,
  Scales,
  Printer,
} from '@phosphor-icons/react';
import {
  downloadPlotCertificatePDF,
  downloadBankableKisanDossierPDF,
  hectaresToAcres,
  type KisanFarmerProfile,
  type KisanLedgerEntry,
  type KisanLanguage,
} from '@/lib/kisanPassportGenerator';
import { buildWhatsAppDeepLink, WHATSAPP_PRESETS } from '@/lib/whatsappDeepLink';

const FarmerMap = dynamic(() => import('@/components/FarmerMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[260px] bg-[#f7f7f4] rounded-xl border border-[#e5e4de] flex items-center justify-center text-xs text-slate-500">
      Loading plot map…
    </div>
  ),
});

interface KisanApiResponse {
  kisan: KisanFarmerProfile & {
    geometry_geojson?: { type: string; coordinates: unknown } | null;
    created_at?: string;
  };
  ledger: KisanLedgerEntry[];
}

type UiLang = 'en' | 'hi' | 'kn' | 'ml' | 'ta';

const UI_STRINGS: Record<
  UiLang,
  {
    badge: string;
    land: string;
    harvest: string;
    sales: string;
    bonus: string;
    plotTitle: string;
    khataTitle: string;
    khataSub: string;
    privacyTitle: string;
    privacyBody: string;
  }
> = {
  en: {
    badge: 'NaturExpress Kisan Digital Passport',
    land: 'Verified Land',
    harvest: 'Recorded Harvest',
    sales: 'Verified Sales',
    bonus: 'EUDR Bonus',
    plotTitle: 'Verified Farm Plot & Boundary',
    khataTitle: 'Digital Farm Khata (Harvest & Sales Ledger)',
    khataSub: 'Permanent record of every kilo harvested and sold — usable for buyer negotiations and bank loans.',
    privacyTitle: 'Farmer Data Ownership & Privacy Guarantee',
    privacyBody: 'Your land boundary, harvest, and sales records are used strictly to prove deforestation-free origin to export buyers and to help you access fair prices and farm loans — never sold or shared for marketing, except as required by applicable law.',
  },
  hi: {
    badge: 'नेचरएक्सप्रेस किसान डिजिटल पासपोर्ट',
    land: 'सत्यापित भूमि',
    harvest: 'कुल उपज (फसल)',
    sales: 'कुल बिक्री',
    bonus: 'EUDR बोनस',
    plotTitle: 'सत्यापित खेत का नक्शा और सीमा',
    khataTitle: 'डिजिटल किसान खाता (फसल और बिक्री रिकॉर्ड)',
    khataSub: 'हर किलो फसल और बिक्री का पक्का डिजिटल रिकॉर्ड — बेहतर दाम और बैंक/KCC लोन के लिए उपयोगी।',
    privacyTitle: 'किसान डेटा सुरक्षा और गोपनीयता गारंटी',
    privacyBody: 'आपकी जमीन, फसल और बिक्री का डेटा केवल निर्यातकों को सत्यापन दिखाने और आपको बेहतर दाम व कृषि लोन दिलाने के लिए है — टैक्स विभाग के साथ साझा नहीं किया जाता।',
  },
  kn: {
    badge: 'ನೇಚರ್‌ಎಕ್ಸ್‌ಪ್ರೆಸ್ ಕಿಸಾನ್ ಡಿಜಿಟಲ್ ಪಾಸ್‌ಪೋರ್ಟ್',
    land: 'ಪರಿಶೀಲಿಸಿದ ಭೂಮಿ',
    harvest: 'ಒಟ್ಟು ಇಳುವರಿ',
    sales: 'ಒಟ್ಟು ಮಾರಾಟ',
    bonus: 'EUDR ಬೋನಸ್',
    plotTitle: 'ಪರಿಶೀಲಿಸಿದ ತೋಟದ ನಕ್ಷೆ ಮತ್ತು ಗಡಿ',
    khataTitle: 'ಡಿಜಿಟಲ್ ಕಿಸಾನ್ ಖಾತಾ (ಬೆಳೆ ಮತ್ತು ಮಾರಾಟ ದಾಖಲೆ)',
    khataSub: 'ಪ್ರತಿ ಕೆಜಿ ಬೆಳೆ ಮತ್ತು ಮಾರಾಟದ ಶಾಶ್ವತ ದಾಖಲೆ — ಉತ್ತಮ ಬೆಲೆ ಮತ್ತು ಬ್ಯಾಂಕ್ ಸಾಲಕ್ಕೆ ಉಪಯುಕ್ತ.',
    privacyTitle: 'ರೈತರ ಡೇಟಾ ಸುರಕ್ಷತೆ ಮತ್ತು ಗೌಪ್ಯತೆ ಭರವಸೆ',
    privacyBody: 'ನಿಮ್ಮ ಜಮೀನು ಮತ್ತು ಮಾರಾಟದ ವಿವರಗಳು ರಫ್ತು ಪರಿಶೀಲನೆ ಮತ್ತು ಕೃಷಿ ಸಾಲಕ್ಕಾಗಿ ಮಾತ್ರ ಬಳಸಲ್ಪಡುತ್ತವೆ — ತೆರಿಗೆ ಇಲಾಖೆಯೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳುವುದಿಲ್ಲ.',
  },
  ml: {
    badge: 'നേച്ചർഎക്സ്പ്രസ് കിസാൻ ഡിജിറ്റൽ പാസ്‌പോർട്ട്',
    land: 'പരിശോധിച്ച ഭൂമി',
    harvest: 'ആകെ വിളവ്',
    sales: 'ആകെ വിൽപ്പന',
    bonus: 'EUDR ബോണസ്',
    plotTitle: 'പരിശോധിച്ച കൃഷിയിട ഭൂപടം',
    khataTitle: 'ഡിജിറ്റൽ കിസാൻ ഖാത (വിളവും വിൽപ്പനയും)',
    khataSub: 'മികച്ച വിലയ്ക്കും ബാങ്ക് വായ്പയ്ക്കും ഉപയോഗിക്കാവുന്ന കൃത്യമായ ഡിജിറ്റൽ രേഖ.',
    privacyTitle: 'കർഷക ഡാറ്റ സുരക്ഷാ ഉറപ്പ്',
    privacyBody: 'നിങ്ങളുടെ ഭൂമി, വിളവ് വിവരങ്ങൾ കയറ്റുമതി പരിശോധനയ്ക്കും കാർഷിക വായ്പയ്ക്കും മാത്രമാണ് ഉപയോഗിക്കുന്നത്.',
  },
  ta: {
    badge: 'நேச்சர்எக்ஸ்பிரஸ் கிசான் டிஜிட்டல் பாஸ்போர்ட்',
    land: 'சரிபார்க்கப்பட்ட நிலம்',
    harvest: 'மொத்த மகசூல்',
    sales: 'மொத்த விற்பனை',
    bonus: 'EUDR போனஸ்',
    plotTitle: 'சரிபார்க்கப்பட்ட பண்ணை வரைபடம்',
    khataTitle: 'டிஜிட்டல் கிசான் கணக்கு (மகசூல் & விற்பனை)',
    khataSub: 'நல்ல விலை மற்றும் வங்கி கடன் பெற உதவும் நிரந்தர டிஜிட்டல் பதிவு.',
    privacyTitle: 'விவசாயி தரவு பாதுகாப்பு உத்தரவாதம்',
    privacyBody: 'உங்கள் நிலம் மற்றும் விற்பனை விவரங்கள் ஏற்றுமதி சரிபார்ப்பு மற்றும் விவசாய கடனுக்கு மட்டுமே பயன்படுத்தப்படும்.',
  },
};

const SOURCE_LABELS: Record<string, string> = {
  whatsapp_photo: 'WhatsApp Slip',
  whatsapp_voice: 'WhatsApp Voice',
  field_capture: 'Field Agent',
  dds_export: 'DDS Export',
  dashboard: 'Verified Log',
};

export default function KisanPassportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<KisanApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'all' | 'harvest' | 'sale'>('all');
  const [copied, setCopied] = useState(false);
  const [uiLang, setUiLang] = useState<UiLang>('en');

  useEffect(() => {
    fetch(`/api/kisan/${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) setError(json.error);
        else {
          setData(json);
          const pref = json?.kisan?.preferred_language as UiLang | undefined;
          if (pref && pref in UI_STRINGS) setUiLang(pref);
        }
      })
      .catch(() => setError('Failed to load Kisan Digital Passport'))
      .finally(() => setLoading(false));
  }, [token]);

  const stats = useMemo(() => {
    const entries = data?.ledger || [];
    const acresVal = hectaresToAcres(data?.kisan?.land_area_hectares || 0);
    const harvests = entries.filter((e) => e.entry_type === 'harvest');
    const sales = entries.filter((e) => e.entry_type === 'sale');
    const totalHarvestKg = harvests.reduce((s, e) => s + Number(e.quantity_kg || 0), 0);
    const totalSoldKg = sales.reduce((s, e) => s + Number(e.quantity_kg || 0), 0);
    const totalSalesInr = sales.reduce((s, e) => s + Number(e.total_amount_inr || 0), 0);
    const pendingInr = sales
      .filter((e) => e.payment_status !== 'paid')
      .reduce((s, e) => s + Number(e.total_amount_inr || 0), 0);
    const totalBonusInr = sales.reduce(
      (s, e) => s + Number(e.quantity_kg || 0) * Number(e.bonus_inr_per_kg || 0),
      0
    );
    const yieldPerAcre = acresVal > 0 ? totalHarvestKg / acresVal : 0;
    return { totalHarvestKg, totalSoldKg, totalSalesInr, pendingInr, totalBonusInr, yieldPerAcre };
  }, [data]);

  const filteredLedger = useMemo(() => {
    const entries = data?.ledger || [];
    if (tab === 'all') return entries;
    return entries.filter((e) => e.entry_type === tab);
  }, [data, tab]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f7f4] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#cce0d6] border-t-[#0f4c3a] rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-600 font-medium">Loading Kisan Digital Passport…</p>
        </div>
      </div>
    );
  }

  if (error || !data?.kisan) {
    return (
      <div className="min-h-screen bg-[#f7f7f4] flex items-center justify-center p-6">
        <div className="bg-white border border-[#e5e4de] rounded-2xl p-8 max-w-md text-center space-y-3 shadow-sm">
          <Warning size={36} weight="duotone" className="text-amber-600 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">Kisan Passport Not Found</h1>
          <p className="text-sm text-slate-600">{error || 'This passport link is invalid or expired.'}</p>
        </div>
      </div>
    );
  }

  const { kisan, ledger } = data;
  const t = UI_STRINGS[uiLang];
  const acres = hectaresToAcres(kisan.land_area_hectares);
  const isCompliant = kisan.satellite_status === 'compliant' && !kisan.deforestation_detected;
  const passportCode = `KISAN-${token.slice(0, 10).toUpperCase()}`;
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const waShareUrl = buildWhatsAppDeepLink({
    text: WHATSAPP_PRESETS.kisan_passport.buildMessage({
      recipientName: kisan.farmer_name,
      passportToken: token,
    }),
  });

  return (
    <div className="min-h-screen bg-[#f7f7f4] text-slate-900 pb-14 print:bg-white print:pb-0">
      {/* Top Green Identity Header */}
      <div className="bg-[#0f4c3a] text-white px-4 sm:px-8 py-6 print:py-4">
        <div className="max-w-4xl mx-auto space-y-3">
          {/* Language Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/15 px-2.5 py-1 rounded-full">
              <ShieldCheck size={14} weight="duotone" />
              {t.badge}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(['en', 'hi', 'kn', 'ml', 'ta'] as UiLang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setUiLang(l)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-colors ${
                    uiLang === l
                      ? 'bg-white text-[#0f4c3a]'
                      : 'bg-white/15 text-emerald-100 hover:bg-white/25'
                  }`}
                >
                  {l === 'en' ? 'EN' : l === 'hi' ? 'हिन्दी' : l === 'kn' ? 'ಕನ್ನಡ' : l === 'ml' ? 'മലയാളം' : 'தமிழ்'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{kisan.farmer_name}</h1>
              <p className="text-xs sm:text-sm text-emerald-100 flex items-center gap-1.5">
                <MapPin size={15} weight="duotone" />
                {[kisan.village, kisan.district, kisan.state].filter(Boolean).join(', ') || 'India'}
                {kisan.crop_type ? ` • ${kisan.crop_type}` : ''}
              </p>
              <p className="text-[11px] text-emerald-200 font-mono">ID: {passportCode}</p>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  isCompliant
                    ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/40'
                    : 'bg-amber-400/20 text-amber-100 border border-amber-300/40'
                }`}
              >
                {isCompliant ? <CheckCircle size={15} weight="fill" /> : <Warning size={15} weight="fill" />}
                {isCompliant ? 'Deforestation-Free Verified' : `Status: ${(kisan.satellite_status || 'pending').toUpperCase()}`}
              </span>
              <span className="text-xs text-emerald-100/90 font-semibold">
                Tier: <strong className="text-white">{kisan.eudr_tier || 'Standard'}</strong>
                {Number(kisan.eudr_bonus_inr_per_kg || 0) > 0
                  ? ` • +₹${kisan.eudr_bonus_inr_per_kg}/kg EUDR Bonus`
                  : ''}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 -mt-4 space-y-6 print:mt-4">
        {/* Action Bar */}
        <div className="bg-white rounded-2xl border border-[#e5e4de] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadPlotCertificatePDF(
                  kisan,
                  (kisan.preferred_language as KisanLanguage) || 'en',
                  currentUrl
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white text-xs font-bold rounded-xl transition-colors"
            >
              <DownloadSimple size={15} weight="duotone" />
              Plot Certificate PDF
            </button>
            <button
              type="button"
              onClick={() => downloadBankableKisanDossierPDF(kisan, ledger, currentUrl)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#eaf2ee] hover:bg-[#dcebe3] text-[#0f4c3a] border border-[#cce0d6] text-xs font-bold rounded-xl transition-colors"
            >
              <Bank size={15} weight="duotone" />
              Bank / KCC Loan Dossier PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#e5e4de] bg-[#fafaf8] hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl"
            >
              <Printer size={14} weight="duotone" />
              Print Card
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  navigator.clipboard.writeText(currentUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#e5e4de] bg-[#fafaf8] hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl"
            >
              <ShareNetwork size={14} weight="duotone" />
              {copied ? 'Link Copied!' : 'Copy Link'}
            </button>
            <a
              href={waShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
            >
              WhatsApp
            </a>
          </div>
        </div>

        {/* 4 Farmer KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-[#e5e4de] p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <Plant size={14} weight="duotone" className="text-[#0f4c3a]" /> {t.land}
            </p>
            <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">{acres.toFixed(2)} Acres</p>
            <p className="text-[11px] text-slate-500 tabular-nums">{Number(kisan.land_area_hectares || 0).toFixed(2)} Hectares</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#e5e4de] p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <Scales size={14} weight="duotone" className="text-[#0f4c3a]" /> {t.harvest}
            </p>
            <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
              {stats.totalHarvestKg.toLocaleString('en-IN')} kg
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {stats.yieldPerAcre > 0 ? `${stats.yieldPerAcre.toFixed(1)} kg/Acre` : 'Digital farm log'}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#e5e4de] p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <CurrencyInr size={14} weight="duotone" className="text-[#0f4c3a]" /> {t.sales}
            </p>
            <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
              ₹{stats.totalSalesInr.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {stats.pendingInr > 0 ? (
                <span className="text-amber-700 font-semibold">Pending: ₹{stats.pendingInr.toLocaleString('en-IN')}</span>
              ) : (
                `${stats.totalSoldKg.toLocaleString('en-IN')} kg sold`
              )}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#e5e4de] p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <ShieldCheck size={14} weight="duotone" className="text-emerald-600" /> {t.bonus}
            </p>
            <p className="text-lg font-bold text-emerald-700 mt-1 tabular-nums">
              ₹{stats.totalBonusInr.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-slate-500">Traceability premium</p>
          </div>
        </div>

        {/* Verified Land Plot Map */}
        <div className="bg-white rounded-2xl border border-[#e5e4de] p-5 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">{t.plotTitle}</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              GPS: {Number(kisan.gps_latitude).toFixed(5)}, {Number(kisan.gps_longitude).toFixed(5)}
              {kisan.survey_number ? ` • Survey/RTC: ${kisan.survey_number}` : ''}
            </span>
          </div>
          <FarmerMap
            farmers={[
              {
                id: kisan.id,
                farmer_name: kisan.farmer_name,
                gps_latitude: kisan.gps_latitude,
                gps_longitude: kisan.gps_longitude,
                land_area_hectares: kisan.land_area_hectares,
                satellite_status:
                  kisan.satellite_status === 'compliant' ||
                  kisan.satellite_status === 'risk' ||
                  kisan.satellite_status === 'failed'
                    ? kisan.satellite_status
                    : 'pending',
                deforestation_detected: Boolean(kisan.deforestation_detected),
                satellite_checked_at: kisan.satellite_checked_at || null,
                village: kisan.village || null,
                district: kisan.district || null,
                state: kisan.state || null,
                crop_type: kisan.crop_type || null,
                shipment_id: 'kisan-passport',
              },
            ]}
            height={260}
            selectedFarmerId={kisan.id}
            onFarmerClick={() => {}}
          />
        </div>

        {/* Digital Khata */}
        <div className="bg-white rounded-2xl border border-[#e5e4de] p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{t.khataTitle}</h2>
              <p className="text-xs text-slate-500">{t.khataSub}</p>
            </div>
            <div className="inline-flex rounded-xl border border-[#e5e4de] bg-[#fafaf8] p-1 text-xs font-semibold print:hidden">
              {(['all', 'harvest', 'sale'] as const).map((tabKey) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setTab(tabKey)}
                  className={`px-3 py-1 rounded-lg capitalize transition-colors ${
                    tab === tabKey ? 'bg-[#0f4c3a] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tabKey === 'all' ? 'All' : tabKey === 'harvest' ? 'Harvests' : 'Sales'}
                </button>
              ))}
            </div>
          </div>

          {filteredLedger.length === 0 ? (
            <div className="bg-[#fafaf8] border border-dashed border-[#e5e4de] rounded-xl p-6 text-center text-xs text-slate-500">
              No {tab === 'all' ? 'harvest or sales' : tab} entries recorded yet. Send a mandi slip photo or voice note on WhatsApp, or ask your field officer to log your harvest.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#e5e4de] text-slate-500">
                    <th className="py-2.5 pr-3 font-semibold">Date</th>
                    <th className="py-2.5 pr-3 font-semibold">Type</th>
                    <th className="py-2.5 pr-3 font-semibold">Crop / Source</th>
                    <th className="py-2.5 pr-3 font-semibold">Buyer</th>
                    <th className="py-2.5 pr-3 font-semibold text-right">Qty (kg)</th>
                    <th className="py-2.5 pr-3 font-semibold text-right">Rate (₹/kg)</th>
                    <th className="py-2.5 pr-3 font-semibold text-right">Total (₹)</th>
                    <th className="py-2.5 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLedger.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#fafaf8]">
                      <td className="py-2.5 pr-3 tabular-nums text-slate-600">
                        {new Date(entry.recorded_at).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            entry.entry_type === 'sale'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-sky-50 text-sky-700 border border-sky-200'
                          }`}
                        >
                          {entry.entry_type}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        <div>{entry.crop_name}</div>
                        <div className="text-[10px] text-slate-400 font-normal">
                          {entry.season ? `${entry.season} • ` : ''}
                          {SOURCE_LABELS[entry.source_channel || 'dashboard'] || 'Verified Log'}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {entry.buyer_name || (entry.entry_type === 'harvest' ? 'Self Harvest' : 'Verified Buyer')}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums font-semibold">
                        {Number(entry.quantity_kg || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-slate-600">
                        {entry.rate_inr_per_kg > 0 ? (
                          <div>
                            <span>₹{Number(entry.rate_inr_per_kg).toFixed(2)}</span>
                            {Number(entry.bonus_inr_per_kg || 0) > 0 && (
                              <span className="block text-[10px] text-emerald-700 font-semibold">
                                +₹{Number(entry.bonus_inr_per_kg).toFixed(2)} bonus
                              </span>
                            )}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums font-bold text-slate-900">
                        {entry.total_amount_inr > 0
                          ? `₹${Number(entry.total_amount_inr).toLocaleString('en-IN')}`
                          : '—'}
                      </td>
                      <td className="py-2.5 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            entry.payment_status === 'paid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : entry.payment_status === 'partial'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {entry.payment_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Trust & Privacy Guarantee */}
        <div className="bg-[#eaf2ee] border border-[#cce0d6] rounded-2xl p-4 text-xs text-[#0f4c3a] flex items-start gap-3">
          <ShieldCheck size={20} weight="duotone" className="shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">{t.privacyTitle}</p>
            <p className="mt-0.5 text-[#0f4c3a]/90">{t.privacyBody}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
