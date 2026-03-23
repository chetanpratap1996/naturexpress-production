import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/AppContext";
import Navbar from "@/components/Navbar";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Inter } from "next/font/google";

// ─── Font ─────────────────────────────────────────────────────────────────────
// Inter loaded once at layout level — no per-page font imports needed
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',           // show text immediately with fallback font
  variable: '--font-inter',  // expose as CSS variable for component use
  preload: true,
});

// ─── Site base URL ────────────────────────────────────────────────────────────
const BASE_URL = 'https://eudr.naturexpress.in';

// ─── Viewport — separate export (Next.js 14+ requirement) ────────────────────
// themeColor controls mobile browser toolbar/status bar color
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,           // allow pinch-zoom up to 5x (accessibility)
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#1a56db' },
    { media: '(prefers-color-scheme: dark)',  color: '#0d2456' },
  ],
  colorScheme: 'light',      // prevents flash of dark colours on light-mode pages
};

// ─── Page metadata ────────────────────────────────────────────────────────────
export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),

  title: {
    default:  'NatureXpress EUDR — Coffee Export Compliance Platform for India',
    template: '%s | NatureXpress EUDR',
  },
  description:
    'Satellite-verified EUDR compliance for Indian coffee, cocoa, and soy exporters. Auto-generate DDS statements, run deforestation checks, and stay EU-ready. Free for up to 3 shipments.',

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

  authors:   [{ name: 'NatureXpress', url: BASE_URL }],
  creator:   'NatureXpress',
  publisher: 'Pratwi Solutions Pvt Ltd',

  // ── Manifest (PWA / Add to Home Screen) ────────────────────────────────────
  manifest: '/manifest.json',

  robots: {
    index:     true,
    follow:    true,
    googleBot: {
      index:              true,
      follow:             true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet':      -1,
    },
  },

  // ── Open Graph ──────────────────────────────────────────────────────────────
  openGraph: {
    type:        'website',
    locale:      'en_IN',
    url:         BASE_URL,
    siteName:    'NatureXpress EUDR',
    title:       'NatureXpress EUDR — Coffee Export Compliance Platform',
    description: 'Satellite-verified EUDR compliance for Indian coffee exporters. Generate DDS, run deforestation checks, stay EU-ready.',
    images: [{
      url:    `${BASE_URL}/images/og-image.png`,
      width:  1200,
      height: 630,
      alt:    'NatureXpress EUDR — EUDR Compliance Platform for Indian Exporters',
    }],
  },

  // ── Twitter / X card ────────────────────────────────────────────────────────
  twitter: {
    card:        'summary_large_image',
    title:       'NatureXpress EUDR — Coffee Export Compliance',
    description: 'Satellite-verified EUDR compliance for Indian coffee exporters. Generate DDS in minutes.',
    images:      [`${BASE_URL}/images/og-image.png`],
    creator:     '@naturexpress',
  },

  alternates: {
    canonical: BASE_URL,
  },

  icons: {
    icon:  [
      { url: '/favicon.ico',              sizes: 'any' },
      { url: '/favicon-16x16.png',        sizes: '16x16',  type: 'image/png' },
      { url: '/favicon-32x32.png',        sizes: '32x32',  type: 'image/png' },
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
    other: [{ rel: 'mask-icon', url: '/safari-pinned-tab.svg', color: '#1a56db' }],
  },
};

// ─── JSON-LD Structured Data ──────────────────────────────────────────────────
const jsonLd = {
  '@context': 'https://schema.org',
  '@type':    'SoftwareApplication',
  name:       'NatureXpress EUDR',
  applicationCategory: 'BusinessApplication',
  operatingSystem:     'Web',
  url:         BASE_URL,
  description: 'EUDR compliance platform for Indian coffee, cocoa, and soy exporters. Features satellite deforestation verification, automated DDS generation, and EU TRACES NT integration.',
  offers: {
    '@type':       'Offer',
    price:         '0',
    priceCurrency: 'INR',
    description:   'Free plan — up to 3 shipments, 50 farmers total',
  },
  provider: {
    '@type': 'Organization',
    name:    'Pratwi Solutions Pvt Ltd',
    url:     BASE_URL,
    address: {
      '@type':        'PostalAddress',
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
  screenshot:             `${BASE_URL}/images/og-image.png`,
  applicationSubCategory: 'Compliance Software',
  keywords:               'EUDR, coffee export, deforestation, DDS, compliance, India, EU regulation',
};

// ─── Root layout ──────────────────────────────────────────────────────────────
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        {/* JSON-LD Structured Data for SEO */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        {/* Preconnect to external services — reduces DNS + TLS handshake time */}
        <link rel="preconnect" href="https://mhiadudtfazbximiereu.supabase.co" />
        <link rel="preconnect" href="https://checkout.razorpay.com" />
        <link rel="preconnect" href="https://api.razorpay.com" />
        <link rel="dns-prefetch" href="https://fonts.gstatic.com" />
      </head>

      <body
        style={{
          margin: 0,
          padding: 0,
          background: '#f5f8ff',
          fontFamily: 'var(--font-inter), Inter, "DM Sans", system-ui, -apple-system, sans-serif',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
          // Prevent text size adjustment on mobile orientation change
          WebkitTextSizeAdjust: '100%',
          textSizeAdjust: '100%',
        }}
      >
        <AppProvider>
          <Navbar />

          <div id="main-content" style={{ minHeight: '100vh' }}>
            {children}
          </div>

          {/* ── Layout styles ───────────────────────────────────────────────── */}
          <style>{`
            *, *::before, *::after {
              box-sizing: border-box;
            }

            /* Sidebar layout offsets */
            #main-content {
              padding-left: 0;
              padding-top: 56px;    /* mobile: navbar height */
            }
            @media (min-width: 1024px) {
              #main-content {
                padding-left: 220px; /* desktop: sidebar width */
                padding-top: 0;
              }
            }

            /* Smooth scrolling for anchor links */
            html {
              scroll-behavior: smooth;
            }

            /* Remove default button/input styles that clash */
            button, input, select, textarea {
              font-family: inherit;
            }

            /* Better tap highlight on mobile */
            * {
              -webkit-tap-highlight-color: rgba(26, 86, 219, 0.1);
            }

            /* Prevent horizontal overflow on mobile */
            body {
              overflow-x: hidden;
            }

            /* Scrollbar styling — thin, branded */
            ::-webkit-scrollbar       { width: 6px; height: 6px; }
            ::-webkit-scrollbar-track { background: transparent; }
            ::-webkit-scrollbar-thumb { background: #c7d7fd; border-radius: 99px; }
            ::-webkit-scrollbar-thumb:hover { background: #1a56db; }

            /* Focus visible outline — accessibility */
            :focus-visible {
              outline: 2px solid #1a56db;
              outline-offset: 2px;
            }

            /* Remove focus ring for mouse users */
            :focus:not(:focus-visible) {
              outline: none;
            }
          `}</style>
        </AppProvider>

        {/* Vercel Analytics — privacy-first, no cookies, no GDPR banners needed */}
        <Analytics />

        {/* Vercel Speed Insights — Core Web Vitals monitoring */}
        <SpeedInsights />
      </body>
    </html>
  );
}
