import type { Metadata } from 'next';
import PricingClient from './PricingClient';

export const metadata: Metadata = {
  title: 'Pricing — NatureXpress EUDR',
  description: 'Quarterly and annual EUDR compliance plans for Indian exporters. Growth at ₹24,999/quarter and Pro Annual at ₹89,000/year — up to 2,500 unique farms, 5,000 Sentinel-2 checks, and EU Buyer Passports.',
  alternates: { canonical: 'https://eudr.naturexpress.in/pricing' },
  openGraph: {
    title: 'Pricing — NatureXpress EUDR Compliance Platform',
    description: 'Simple quarterly & annual plans (Growth ₹24,999/qtr, Pro ₹89,000/yr) — zero onboarding fees.',
    url: 'https://eudr.naturexpress.in/pricing',
    siteName: 'NatureXpress EUDR',
    type: 'website',
    images: [{ url: '/images/og-default.png', width: 1200, height: 630, alt: 'NatureXpress EUDR Pricing' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pricing — NatureXpress EUDR',
    description: 'Growth at ₹24,999/quarter and Pro Annual at ₹89,000/year. Full EUDR compliance for Indian exporters.',
    images: ['/images/og-default.png'],
  },
};

export default function PricingPage() {
  return <PricingClient />;
}
