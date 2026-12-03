export type WhatsAppPresetId =
  | 'farmer_gps'
  | 'field_capture'
  | 'land_record_rtc'
  | 'buyer_passport'
  | 'kisan_passport';

export interface WhatsAppPresetContext {
  recipientName?: string;
  companyName?: string;
  portalToken?: string;
  shipmentName?: string;
  referenceNumber?: string;
  passportToken?: string;
  baseUrl?: string;
}

export interface WhatsAppPresetDefinition {
  id: WhatsAppPresetId;
  label: string;
  description: string;
  buildMessage: (ctx: WhatsAppPresetContext) => string;
}

/**
 * Normalizes a phone number for wa.me deep links.
 * Defaults 10-digit Indian mobile numbers to +91. Returns null if invalid.
 */
export function normalizeWhatsAppPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

/**
 * Builds a zero-cost, API-key-free wa.me 1-tap deep link with a preset message.
 */
export function buildWhatsAppDeepLink(params: {
  phone?: string | null;
  text: string;
}): string {
  const normalized = normalizeWhatsAppPhone(params.phone);
  const encodedText = encodeURIComponent(params.text);
  return normalized
    ? `https://wa.me/${normalized}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

function getBaseUrl(override?: string): string {
  if (override) return override.replace(/\/$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://eudr.naturexpress.in';
}

export const WHATSAPP_PRESETS: Record<WhatsAppPresetId, WhatsAppPresetDefinition> = {
  farmer_gps: {
    id: 'farmer_gps',
    label: 'Request Farm GPS & Details',
    description: 'Ask farmer/supplier to reply with WhatsApp Location Pin & farm details',
    buildMessage: (ctx) => {
      const base = getBaseUrl(ctx.baseUrl);
      const name = ctx.recipientName || 'Partner';
      const org = ctx.companyName ? ` for ${ctx.companyName}` : '';
      const portalLine = ctx.portalToken
        ? `\n\nOr submit directly via our portal link:\n${base}/supplier-portal?token=${encodeURIComponent(ctx.portalToken)}`
        : '';
      return [
        `Namaste ${name},`,
        `To complete EU Deforestation Regulation (EUDR) verification${org}, please reply to this WhatsApp chat with:`,
        `1. Your WhatsApp Location Pin (stand at the farm/estate and tap Attach -> Location -> Send your current location)\n2. Farmer / Estate Name & Village\n3. Approximate Area (Acres or Hectares) & Commodity${portalLine}`,
        `Thank you!`,
      ].join('\n\n');
    },
  },
  field_capture: {
    id: 'field_capture',
    label: 'Send Field Capture PWA (Team)',
    description: 'Share offline GPS polygon tool with your logged-in field team',
    buildMessage: (ctx) => {
      const base = getBaseUrl(ctx.baseUrl);
      const name = ctx.recipientName || 'Field Team';
      return [
        `Hi ${name},`,
        `Open the NatureXpress EUDR Field Capture tool (works offline in estates/villages) to record walk-around GPS polygons:`,
        `${base}/field-capture`,
        `Sign in with your NatureXpress account before heading to the field so captured plots sync directly to your shipment.`,
      ].join('\n\n');
    },
  },
  land_record_rtc: {
    id: 'land_record_rtc',
    label: 'Request RTC / 7-12 Land Record',
    description: 'Ask farmer/aggregator for clear photo of land ownership record',
    buildMessage: (ctx) => {
      const name = ctx.recipientName || 'Partner';
      return [
        `Namaste ${name},`,
        `To complete EUDR legality verification${ctx.shipmentName ? ` for ${ctx.shipmentName}` : ''}, please reply here with:`,
        `1. A clear photo of your RTC / 7-12 / Pahani / Lease Deed\n2. Survey / Plot Number\n3. Your WhatsApp Location Pin from the farm plot`,
        `Thank you!`,
      ].join('\n\n');
    },
  },
  buyer_passport: {
    id: 'buyer_passport',
    label: 'Share EU Buyer Passport',
    description: 'Send verified EUDR Compliance Passport & GeoJSON link to EU buyer',
    buildMessage: (ctx) => {
      const base = getBaseUrl(ctx.baseUrl);
      const token = ctx.passportToken || ctx.referenceNumber || '';
      const passportUrl = token ? `${base}/passport/${encodeURIComponent(token)}` : `${base}/dds`;
      return [
        `Hello${ctx.recipientName ? ` ${ctx.recipientName}` : ''},`,
        `Here is your EUDR Compliance Passport${ctx.referenceNumber ? ` (${ctx.referenceNumber})` : ''} with satellite deforestation verification & RFC 7946 GeoJSON:`,
        passportUrl,
        `Ready for EU TRACES NT downstream reference.`,
      ].join('\n\n');
    },
  },
  kisan_passport: {
    id: 'kisan_passport',
    label: 'Send Kisan Digital Passport',
    description: 'Share farmer-owned Kisan Passport, Khata & Bank/Loan Dossier link',
    buildMessage: (ctx) => {
      const base = getBaseUrl(ctx.baseUrl);
      const token = ctx.passportToken || '';
      const kisanUrl = token ? `${base}/kisan/${encodeURIComponent(token)}` : `${base}/supplier-portal`;
      return [
        `Namaste ${ctx.recipientName || 'Kisan Bhai/Behan'},`,
        `Your NaturExpress Kisan Digital Passport & Farm Khata is ready!`,
        `Use this link to view your verified land map, harvest & sales ledger, and download your Bank/KCC Loan Income Dossier:`,
        kisanUrl,
        `Your data is strictly for your farm records & export buyer verification.`,
      ].join('\n\n');
    },
  },
};
