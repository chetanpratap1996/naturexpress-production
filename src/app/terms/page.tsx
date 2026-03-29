import type { Metadata } from 'next';
import TermsClient from './TermsClient';

export const metadata: Metadata = {
  title: 'Terms & Conditions — NatureXpress EUDR',
  description:
    'NatureXpress EUDR Terms & Conditions. Service terms, SLA, liability limitations, refund policy, and EUDR compliance disclaimer. Pratwi Solutions Pvt. Ltd.',
  openGraph: {
    title: 'Terms & Conditions — NatureXpress EUDR',
    description:
      'Service terms for the NatureXpress EUDR compliance platform. Covers SLA, liability, refund policy, and EUDR compliance disclaimer.',
    url: 'https://eudr.naturexpress.in/terms',
    images: [{ url: 'https://eudr.naturexpress.in/images/og-image.png', width: 1200, height: 630, alt: 'NatureXpress EUDR Terms & Conditions' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms & Conditions — NatureXpress EUDR',
    description: 'Terms of service for the NatureXpress EUDR compliance platform.',
    images: ['https://eudr.naturexpress.in/images/og-image.png'],
  },
  alternates: { canonical: 'https://eudr.naturexpress.in/terms' },
};

export default function TermsPage() {
  return <TermsClient />;
}
