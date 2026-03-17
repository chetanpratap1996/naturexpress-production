import type { Metadata } from 'next';
import LandingClient from './LandingClient';

// ─────────────────────────────────────────────────────────────────────────────
// SSR Metadata — Google reads this even before JS loads
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: 'EUDR Compliance Platform for Indian Coffee Exporters | NatureXpress',
  description:
    "India's EUDR compliance platform for coffee, cocoa & timber exporters. Satellite-verified due diligence, auto-generate DDS statements, TRACES NT XML export. Keep your EU market access.",
  keywords: [
    'EUDR compliance India',
    'coffee exporter EUDR',
    'due diligence statement India',
    'EUDR platform India',
    'EU deforestation regulation coffee',
    'TRACES NT XML India',
    'EUDR Karnataka coffee',
    'deforestation-free coffee India',
    'NatureXpress EUDR',
  ],
  authors: [{ name: 'Pratwi Solutions Private Limited' }],
  creator: 'NatureXpress',
  publisher: 'Pratwi Solutions Private Limited',
  metadataBase: new URL('https://eudr.naturexpress.in'),
  alternates: {
    canonical: 'https://eudr.naturexpress.in',
  },
  openGraph: {
    title: 'NatureXpress EUDR — Compliance Made Simple for Indian Coffee Exporters',
    description:
      "Don't lose your EU buyers. Satellite-verified EUDR compliance. Auto-generate Due Diligence Statements and TRACES NT XML in minutes.",
    url: 'https://eudr.naturexpress.in',
    siteName: 'NatureXpress EUDR',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: 'https://naturexpress.in/wp-content/uploads/2025/07/Untitled-design-12-1.png',
        width: 1200,
        height: 630,
        alt: 'NatureXpress EUDR Compliance Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NatureXpress EUDR — Compliance for Indian Coffee Exporters',
    description:
      'Satellite-verified due diligence. Auto DDS + TRACES NT XML. Built for Indian exporters.',
    images: ['https://naturexpress.in/wp-content/uploads/2025/07/Untitled-design-12-1.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// JSON-LD structured data — helps Google show rich results
// ─────────────────────────────────────────────────────────────────────────────

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'NatureXpress EUDR Compliance Platform',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: 'https://eudr.naturexpress.in',
  description:
    "India's EUDR compliance platform. Satellite-verified due diligence for coffee, cocoa & timber exporters. Auto-generate DDS and TRACES NT XML.",
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'INR',
    description: 'Free to start',
  },
  publisher: {
    '@type': 'Organization',
    name: 'Pratwi Solutions Private Limited (NatureXpress)',
    url: 'https://naturexpress.in',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Indore',
      addressRegion: 'Madhya Pradesh',
      addressCountry: 'IN',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'support@eudr.naturexpress.in',
      contactType: 'customer support',
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Page — Server Component (no 'use client' here — this is what Google reads)
// ─────────────────────────────────────────────────────────────────────────────

export default function Page() {
  return (
    <>
      {/* JSON-LD injected into <head> for Google rich results */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/*
        LandingClient contains all the interactive parts:
        nav, hero, AuthCard, stats, features, how-it-works, CTA, footer.
        It uses 'use client' internally so all your useState/useEffect/router
        logic works exactly as before.
      */}
      <LandingClient />
    </>
  );
}
