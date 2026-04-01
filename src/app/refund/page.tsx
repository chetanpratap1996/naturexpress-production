import type { Metadata } from 'next';
import RefundClient from './RefundClient';

export const metadata: Metadata = {
  title: 'Refund Policy — NatureXpress EUDR',
  description:
    'NatureXpress EUDR Refund Policy. 7-day refund window, clear eligibility criteria, and a simple process via Razorpay. Understand your rights before purchasing.',
  openGraph: {
    title: 'Refund Policy — NatureXpress EUDR',
    description:
      'Fair and transparent refund policy for the NatureXpress EUDR compliance platform. 7-day refund window, processed through Razorpay within 7-14 business days.',
    url: 'https://eudr.naturexpress.in/refund',
    siteName: 'NatureXpress EUDR',
    locale: 'en_IN',
    type: 'website',
    images: [{ url: 'https://eudr.naturexpress.in/images/og-image.png', width: 1200, height: 630, alt: 'NatureXpress EUDR Refund Policy' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Refund Policy — NatureXpress EUDR',
    description: '7-day refund window for the NatureXpress EUDR compliance platform. Simple process, fast turnaround.',
    images: ['https://eudr.naturexpress.in/images/og-image.png'],
  },
  alternates: { canonical: 'https://eudr.naturexpress.in/refund' },
};

export default function RefundPage() {
  return <RefundClient />;
}
