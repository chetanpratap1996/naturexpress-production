import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/AppContext";
import Navbar from "@/components/Navbar";

const BASE_URL = 'https://eudr.naturexpress.in';

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: 'NatureXpress EUDR — Coffee Export Compliance Platform for India',
    template: '%s | NatureXpress EUDR',
  },
  description:
    'Satellite-verified EUDR compliance for Indian coffee, cocoa, and soy exporters. Auto-generate DDS statements, run deforestation checks, and stay EU-ready. Free for up to 5 shipments.',
  keywords: [
    'EUDR compliance India',
    'EU deforestation regulation coffee',
    'DDS statement generator',
    'EUDR software exporters',
    'coffee export compliance EU',
    'TRACES NT filing India',
    'satellite deforestation check',
    'EUDR due diligence statement',
  ],
  authors: [{ name: 'NatureXpress', url: BASE_URL }],
  creator: 'NatureXpress',
  publisher: 'Pratwi Solutions Pvt Ltd',
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: BASE_URL,
    siteName: 'NatureXpress EUDR',
    title: 'NatureXpress EUDR — Coffee Export Compliance Platform',
    description: 'Satellite-verified EUDR compliance for Indian coffee exporters. Generate DDS, run deforestation checks, stay EU-ready.',
    images: [
      {
        url: `${BASE_URL}/images/og-image.png`,
        width: 1200,
        height: 630,
        alt: 'NatureXpress EUDR — EUDR Compliance Platform for Indian Exporters',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NatureXpress EUDR — Coffee Export Compliance',
    description: 'Satellite-verified EUDR compliance for Indian coffee exporters. Generate DDS in minutes.',
    images: [`${BASE_URL}/images/og-image.png`],
    creator: '@naturexpress',
  },
  alternates: {
    canonical: BASE_URL,
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

// JSON-LD Structured Data — SoftwareApplication schema
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'NatureXpress EUDR',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: BASE_URL,
  description:
    'EUDR compliance platform for Indian coffee, cocoa, and soy exporters. Features satellite deforestation verification, automated DDS generation, and EU TRACES NT integration.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'INR',
    description: 'Free plan — up to 5 shipments, 20 farmers per shipment',
  },
  provider: {
    '@type': 'Organization',
    name: 'Pratwi Solutions Pvt Ltd',
    url: BASE_URL,
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'IN',
    },
  },
  featureList: [
    'Satellite deforestation checks (Sentinel-2)',
    'EUDR Due Diligence Statement (DDS) generation',
    'EU TRACES NT XML export',
    'Bulk farmer GPS upload via CSV',
    'Compliance score tracking',
    'Supplier portal with magic links',
  ],
  screenshot: `${BASE_URL}/images/og-image.png`,
  applicationSubCategory: 'Compliance Software',
  keywords: 'EUDR, coffee export, deforestation, DDS, compliance, India, EU regulation',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="antialiased" style={{ margin: 0, padding: 0, background: '#f5f8ff' }}>
        <AppProvider>
          <Navbar />
          <div id="main-content" style={{ minHeight: '100vh' }}>
            {children}
          </div>
          <style>{`
            #main-content {
              padding-left: 0;
              padding-top: 56px;
            }
            @media (min-width: 1024px) {
              #main-content {
                padding-left: 220px;
                padding-top: 0;
              }
            }
          `}</style>
        </AppProvider>
      </body>
    </html>
  );
}
