import type { Metadata } from 'next';
import PricingClient from './PricingClient';

export const metadata: Metadata = {
  title: 'Pricing — NatureXpress EUDR',
  description: 'Free plan to get started. Pro at ₹4,999/month for full EUDR compliance — 200 shipments, 5,000 farmers, satellite checks, DDS statements, TRACES NT XML, and AI Compliance Advisor.',
  alternates: { canonical: 'https://eudr.naturexpress.in/pricing' },
  openGraph: {
    title: 'Pricing — NatureXpress EUDR Compliance Platform',
    description: 'Start free. Pro plan from ₹4,999/month — full EUDR compliance for Indian coffee and spice exporters. Satellite-verified DDS, TRACES NT XML, supplier portal.',
    url: 'https://eudr.naturexpress.in/pricing',
    siteName: 'NatureXpress EUDR',
    type: 'website',
    images: [{ url: '/images/og-default.png', width: 1200, height: 630, alt: 'NatureXpress EUDR Pricing' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pricing — NatureXpress EUDR',
    description: 'Start free. Pro from ₹4,999/month. Full EUDR compliance for Indian exporters.',
    images: ['/images/og-default.png'],
  },
};

export default function PricingPage() {
  return <PricingClient />;
}
