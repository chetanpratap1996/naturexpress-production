import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ── Image optimisation ─────────────────────────────────────────────────────
  images: {
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000, // 1 year
    remotePatterns: [
      { protocol: 'https', hostname: 'naturexpress.in',         pathname: '/**' },
      { protocol: 'https', hostname: 'eudr.naturexpress.in',    pathname: '/**' },
      { protocol: 'https', hostname: '*.supabase.co',           pathname: '/storage/v1/object/public/**' },
    ],
  },

  // ── Compiler ───────────────────────────────────────────────────────────────
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },

  // ── HTTP headers ───────────────────────────────────────────────────────────
  async headers() {
    return [
      // ── All routes: security + explicit indexing allow ─────────────────
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options',           value: 'DENY' },
          { key: 'X-Content-Type-Options',     value: 'nosniff' },
          { key: 'Referrer-Policy',            value: 'strict-origin-when-cross-origin' },
          { key: 'X-XSS-Protection',           value: '1; mode=block' },
          // Override any platform-level noindex on public routes
          { key: 'X-Robots-Tag',               value: 'index, follow' },
          { key: 'Cache-Control',              value: 'public, max-age=3600, must-revalidate' },
        ],
      },

      // ── Private/auth routes: block crawlers ───────────────────────────
      {
        source: '/(dashboard|shipments|farmers|dds|suppliers|team|settings|login|auth|supplier-portal|upgrade|plans|satellite|documents|assessment|results|profile)(.*)',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
        ],
      },

      // ── Static assets: aggressive long-term caching ───────────────────
      {
        source: '/images/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },

      // ── Video assets: long-term cache (hero background, etc.) ─────────
      {
        source: '/(.*)\.mp4',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
          { key: 'Accept-Ranges', value: 'bytes' }, // enables video seekbar
        ],
      },
      {
        source: '/(.*)\.webm',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
          { key: 'Accept-Ranges', value: 'bytes' },
        ],
      },

      // ── API routes: no caching ────────────────────────────────────────
      {
        source: '/api/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
        ],
      },
    ];
  },

  // ── Compression ───────────────────────────────────────────────────────────
  compress: true, // gzip / brotli — explicit (default true, documented for clarity)

  // ── Experimental ──────────────────────────────────────────────────────────
  experimental: {
    optimizeCss: true,
    optimizePackageImports: [
      'lucide-react',
      'recharts',
      '@supabase/supabase-js',
      'framer-motion',
      'motion',
    ],
  },
};

export default nextConfig;
