// lib/passportQr.ts — Pure-JS scannable QR Code generator (SVG & DataURL)
// Zero external API dependency. Works on server, client, emails, and printed coffee-bag labels.

import QRCode from 'qrcode';

export async function generatePassportQrSvg(url: string, size = 220): Promise<string> {
  return QRCode.toString(url, {
    type: 'svg',
    width: size,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0d1411',
      light: '#ffffff',
    },
  });
}

export async function generatePassportQrDataUrl(url: string, size = 320): Promise<string> {
  return QRCode.toDataURL(url, {
    width: size,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0d1411',
      light: '#ffffff',
    },
  });
}
