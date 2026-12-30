import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Inter, Outfit } from "next/font/google";
import Script from "next/script";
import AttributionCapture from "@/components/AttributionCapture";

// ─── Fonts ────────────────────────────────────────────────────────────────────
// next/font handles preloading, display:swap, and zero-FOUC automatically.
// Both fonts are exposed as CSS variables for all components.
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
  preload: true,
});

const outfit = Outfit({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-outfit',
  weight: ['400', '500', '600', '700', '800', '900'],
  preload: true,
});

// ─── Site base URL ────────────────────────────────────────────────────────────
const BASE_URL = 'https://eudr.naturexpress.in';

// ─── Viewport — separate export (Next.js 14+ requirement) ────────────────────
// themeColor controls mobile browser toolbar/status bar color
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  maximumScale: 5,           // allow pinch-zoom up to 5x (accessibility)
  themeColor: '#ffffff',
  colorScheme: 'light',      // prevents flash of dark colours on light-mode pages
};

// ─── Page metadata ────────────────────────────────────────────────────────────
export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),

  title: {
    default: 'NatureXpress EUDR — Coffee Export Compliance Platform for India',
    template: '%s | NatureXpress EUDR',
  },
  description:
    'Satellite-verified EUDR compliance for Indian coffee, cocoa, and soy exporters. Auto-generate DDS statements, run deforestation checks, and stay EU-ready. Complimentary 5-plot satellite check.',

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

  // ── Manifest (PWA / Add to Home Screen) ────────────────────────────────────
  manifest: '/manifest.json',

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

  // ── Open Graph ──────────────────────────────────────────────────────────────
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: BASE_URL,
    siteName: 'NatureXpress EUDR',
    title: 'NatureXpress EUDR — Coffee Export Compliance Platform',
    description: 'Satellite-verified EUDR compliance for Indian coffee exporters. Generate DDS, run deforestation checks, stay EU-ready.',
    images: [{
      url: `${BASE_URL}/images/og-image.png`,
      width: 1200,
      height: 630,
      alt: 'NatureXpress EUDR — EUDR Compliance Platform for Indian Exporters',
    }],
  },

  // ── Twitter / X card ────────────────────────────────────────────────────────
  twitter: {
    card: 'summary_large_image',
    title: 'NatureXpress EUDR — Coffee Export Compliance',
    description: 'Satellite-verified EUDR compliance for Indian coffee exporters. Generate DDS in minutes.',
    images: [`${BASE_URL}/images/og-image.png`],
    creator: '@naturexpress',
  },

  // No global canonical — each page sets its own via alternates.canonical
  // in its own metadata export to prevent layout-level canonical bleed.

  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

// ─── Root layout ──────────────────────────────────────────────────────────────
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`}>
      <head>
        {/*
          Preconnect to external services.
          Google Fonts is NOT here because next/font handles it directly
          (no client-side @import = no FOUC, fonts preloaded in <head>).
        */}
        <link rel="preconnect" href="https://mhiadudtfazbximiereu.supabase.co" />
        <link rel="preconnect" href="https://checkout.razorpay.com" />
        <link rel="preconnect" href="https://api.razorpay.com" />
      </head>

      <body
        style={{
          margin: 0,
          padding: 0,
          background: '#f7f7f4',
          color: '#141815',
          fontFamily: 'var(--font-inter, Inter), "DM Sans", system-ui, -apple-system, sans-serif',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
          WebkitTextSizeAdjust: '100%',
          textSizeAdjust: '100%',
        }}
      >
        <AttributionCapture />
        <div id="main-content" style={{ minHeight: '100dvh' }}>
          {children}
        </div>

        {/* Google Analytics */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-85YKZSPLR9"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-85YKZSPLR9');
          `}
        </Script>

        {/* Vercel Analytics — privacy-first, no cookies, no GDPR banners needed */}
        <Analytics />

        {/* Vercel Speed Insights — Core Web Vitals monitoring */}
        <SpeedInsights />
      </body>
    </html>
  );
}
