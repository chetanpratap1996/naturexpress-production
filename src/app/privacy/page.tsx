import type { Metadata } from 'next';
import PrivacyClient from './PrivacyClient';

export const metadata: Metadata = {
  title: 'Privacy Policy — NatureXpress EUDR',
  description:
    'NatureXpress EUDR Privacy Policy. How we collect, use, and protect your personal data and farmer information. GDPR-compliant. Last updated 2026.',
  openGraph: {
    title: 'Privacy Policy — NatureXpress EUDR',
    description:
      'How NatureXpress EUDR collects, uses, and protects your data. GDPR-compliant privacy practices for Indian exporters and their farmer networks.',
    url: 'https://eudr.naturexpress.in/privacy',
    images: [{ url: 'https://eudr.naturexpress.in/images/og-image.png', width: 1200, height: 630, alt: 'NatureXpress EUDR Privacy Policy' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy — NatureXpress EUDR',
    description: 'GDPR-compliant privacy policy for NatureXpress EUDR platform users.',
    images: ['https://eudr.naturexpress.in/images/og-image.png'],
  },
  alternates: { canonical: 'https://eudr.naturexpress.in/privacy' },
};

export default function PrivacyPage() {
  return <PrivacyClient />;
}
