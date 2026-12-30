// lib/intlConfig.ts
// Shared configuration for localized EU landing pages (/de, /it, /nl) and WhatsApp/demo links.

export const SITE_URL = 'https://eudr.naturexpress.in';
export const WHATSAPP_NUMBER = '918077170715';
export const WHATSAPP_DISPLAY = '+91 80771 70715';

export const LOCALE_ALTERNATES = {
  languages: {
    'en': `${SITE_URL}/`,
    'de-DE': `${SITE_URL}/de`,
    'it-IT': `${SITE_URL}/it`,
    'nl-NL': `${SITE_URL}/nl`,
    'x-default': `${SITE_URL}/`,
  },
};

export function buildWhatsAppUrl(prefillMessage: string, sourceTag = 'site'): string {
  const text = `${prefillMessage} [ref:${sourceTag}]`.trim();
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function buildCalUrl(sourceTag = 'site'): string {
  return `/contact?from=${encodeURIComponent(sourceTag)}`;
}
