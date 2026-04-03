import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/AppContext";
import Navbar from "@/components/Navbar";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Inter } from "next/font/google";
import Script from "next/script";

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

  // No global canonical — each page sets its own via alternates.canonical
  // in its own metadata export to prevent layout-level canonical bleed.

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

            /* ── NatureXpress motion system ───────────────────────────────────
               All animations are pure CSS — zero JS, zero bundle cost.
               Use class names: nx-fade-in, nx-slide-up, nx-slide-in-right,
               nx-slide-in-left, nx-scale-in, nx-bounce-in on any element.
               Keyframes are also available directly via animation property.
            ─────────────────────────────────────────────────────────────────── */

            /* Fade in — generic entry for cards, panels, modals */
            @keyframes nx-fadeIn {
              from { opacity: 0; }
              to   { opacity: 1; }
            }
            .nx-fade-in {
              animation: nx-fadeIn 0.25s ease both;
            }

            /* Slide up — timeline items, list rows, toasts */
            @keyframes nx-slideUp {
              from { opacity: 0; transform: translateY(12px); }
              to   { opacity: 1; transform: translateY(0); }
            }
            .nx-slide-up {
              animation: nx-slideUp 0.28s ease both;
            }

            /* Slide in from right — drawers, panels */
            @keyframes nx-slideInRight {
              from { opacity: 0; transform: translateX(18px); }
              to   { opacity: 1; transform: translateX(0); }
            }
            .nx-slide-in-right {
              animation: nx-slideInRight 0.25s ease both;
            }

            /* Slide in from left — wizard steps going forward */
            @keyframes nx-slideInLeft {
              from { opacity: 0; transform: translateX(-18px); }
              to   { opacity: 1; transform: translateX(0); }
            }
            .nx-slide-in-left {
              animation: nx-slideInLeft 0.25s ease both;
            }

            /* Scale in — modals, dropdowns, tooltips */
            @keyframes nx-scaleIn {
              from { opacity: 0; transform: scale(0.94); }
              to   { opacity: 1; transform: scale(1); }
            }
            .nx-scale-in {
              animation: nx-scaleIn 0.2s cubic-bezier(0.34,1.56,0.64,1) both;
            }

            /* Bounce in — checkmarks, success icons, badges */
            @keyframes nx-bounceIn {
              0%   { opacity: 0; transform: scale(0.5); }
              60%  { opacity: 1; transform: scale(1.15); }
              80%  { transform: scale(0.95); }
              100% { transform: scale(1); }
            }
            .nx-bounce-in {
              animation: nx-bounceIn 0.45s cubic-bezier(0.34,1.56,0.64,1) both;
            }

            /* Shimmer — skeleton loading placeholders */
            @keyframes nx-shimmer {
              0%   { opacity: 1; }
              50%  { opacity: 0.45; }
              100% { opacity: 1; }
            }
            .nx-shimmer {
              animation: nx-shimmer 1.6s ease-in-out infinite;
            }

            /* Spin — loading spinners */
            @keyframes nx-spin {
              to { transform: rotate(360deg); }
            }
            .nx-spin {
              animation: nx-spin 0.7s linear infinite;
            }

            /* Pulse — satellite pending dots, live indicators */
            @keyframes nx-pulse {
              0%, 100% { opacity: 1; }
              50%       { opacity: 0.35; }
            }
            .nx-pulse {
              animation: nx-pulse 1.8s ease-in-out infinite;
            }

            /* Ping — ripple ring on map pins, notification dots */
            @keyframes nx-ping {
              0%   { transform: scale(1);   opacity: 0.8; }
              75%  { transform: scale(1.8); opacity: 0; }
              100% { transform: scale(1.8); opacity: 0; }
            }
            .nx-ping {
              animation: nx-ping 1.4s cubic-bezier(0,0,0.2,1) infinite;
            }

            /* Shake — error cards, validation fails */
            @keyframes nx-shake {
              0%,100% { transform: translateX(0); }
              15%     { transform: translateX(-6px); }
              30%     { transform: translateX(5px); }
              45%     { transform: translateX(-4px); }
              60%     { transform: translateX(3px); }
              75%     { transform: translateX(-2px); }
            }
            .nx-shake {
              animation: nx-shake 0.45s ease both;
            }

            /* Wiggle — lock icons, warning indicators */
            @keyframes nx-wiggle {
              0%,100% { transform: rotate(0deg); }
              20%     { transform: rotate(-8deg); }
              40%     { transform: rotate(7deg); }
              60%     { transform: rotate(-5deg); }
              80%     { transform: rotate(4deg); }
            }
            .nx-wiggle {
              animation: nx-wiggle 0.5s ease both;
            }

            /* Progress bar fill — usage meters, onboarding steps */
            @keyframes nx-fillWidth {
              from { width: 0%; }
            }
            /* Applied inline: animation: nx-fillWidth 0.8s ease both */

            /* Stagger helpers — add delay to nth children for cascade effect */
            .nx-stagger-1 { animation-delay: 0.05s; }
            .nx-stagger-2 { animation-delay: 0.10s; }
            .nx-stagger-3 { animation-delay: 0.15s; }
            .nx-stagger-4 { animation-delay: 0.20s; }
            .nx-stagger-5 { animation-delay: 0.25s; }
            .nx-stagger-6 { animation-delay: 0.30s; }

            /* Respect user preference — disable all motion if requested */
            @media (prefers-reduced-motion: reduce) {
              *, *::before, *::after {
                animation-duration:        0.01ms !important;
                animation-iteration-count: 1      !important;
                transition-duration:       0.01ms !important;
              }
            }
          `}</style>
        </AppProvider>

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
