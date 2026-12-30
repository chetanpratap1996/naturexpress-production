import type { Metadata } from 'next';
import LandingNavbar from '@/components/landing/LandingNavbar';
import HeroSection from '@/components/landing/HeroSection';
import ProductVideoSection from '@/components/landing/ProductVideoSection';
import CommoditiesStrip from '@/components/landing/CommoditiesStrip';
import PainPointsSection from '@/components/landing/PainPointsSection';
import WorkflowTabs from '@/components/landing/WorkflowTabs';
import ComparisonSection from '@/components/landing/ComparisonSection';
import AuditPackageSection from '@/components/landing/AuditPackageSection';
import FeaturesGrid from '@/components/landing/FeaturesGrid';
import PricingSection from '@/components/landing/PricingSection';
import FAQSection from '@/components/landing/FAQSection';
import { LANDING_FAQS } from '@/components/landing/faqData';
import FinalCTA from '@/components/landing/FinalCTA';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'EUDR Compliance & TRACES NT Filing for Indian Exporters | NatureXpress',
  description:
    'Validate smallholder GPS coordinates and estate polygons, run ESA Sentinel-2 deforestation checks against the Dec 31, 2020 baseline, and export TRACES NT XML for Indian coffee, cocoa, soy, and timber exports.',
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
    title: 'NatureXpress EUDR — Due Diligence & TRACES NT Filing for Indian Exporters',
    description:
      'Satellite-verified EUDR compliance. Validate farmer polygons, run Dec 2020 Sentinel-2 checks, and export TRACES NT XML.',
    url: 'https://eudr.naturexpress.in',
    siteName: 'NatureXpress EUDR',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: 'https://eudr.naturexpress.in/images/og-image.png',
        width: 1200,
        height: 630,
        alt: 'NatureXpress EUDR Compliance Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NatureXpress EUDR — Compliance for Indian Exporters',
    description:
      'Satellite-verified due diligence, GeoJSON polygon validation, and TRACES NT XML export.',
    images: ['https://eudr.naturexpress.in/images/og-image.png'],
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

const softwareJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'NatureXpress EUDR Compliance Platform',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: 'https://eudr.naturexpress.in',
  description:
    'EUDR compliance platform for Indian coffee, cocoa, soy, and timber exporters. Satellite-verified due diligence, Article 9 polygon validation, and TRACES NT XML export.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'INR',
    description: 'Complimentary 5-plot Pre-Purchase Satellite Check — no credit card required',
  },
  publisher: {
    '@type': 'Organization',
    name: 'Pratwi Solutions Private Limited (NatureXpress)',
    url: 'https://eudr.naturexpress.in',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Indore',
      addressRegion: 'Madhya Pradesh',
      addressCountry: 'IN',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'support@naturexpress.in',
      telephone: '+91-80771-70715',
      contactType: 'customer support',
    },
  },
};

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: LANDING_FAQS.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.a,
    },
  })),
};

export default function Page() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <LandingNavbar />
      <main>
        <HeroSection />
        <ProductVideoSection />
        <CommoditiesStrip />
        <PainPointsSection />
        <WorkflowTabs />
        <ComparisonSection />
        <AuditPackageSection />
        <FeaturesGrid />
        <PricingSection />
        <FAQSection />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
