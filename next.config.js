/** @type {import('next').NextConfig} */
const nextConfig = {
  // Image optimization
  images: {
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000, // 1 year cache
    
    // RESOLVING DEPRECATION: Using remotePatterns instead of domains
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'naturexpress.in',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'eudr.naturexpress.in',
        pathname: '/**',
      },
      {
        protocol: 'https',
        // Replace 'your-supabase-project' with your actual Supabase ID if you have it
        hostname: '*.supabase.co', 
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },

  // Compiler options
  compiler: {
    // Remove console logs only in production for better performance and security
    removeConsole: process.env.NODE_ENV === 'production',
  },

  // Headers for performance & security
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // Security headers
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          // Allow Google to index all pages by default
          { key: 'X-Robots-Tag', value: 'index, follow' },
          // Cache control for general pages
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, must-revalidate',
          },
        ],
      },
      // Private/auth pages — explicitly block crawlers via HTTP header
      {
        source: '/(dashboard|shipments|farmers|dds|suppliers|team|settings|login|auth|supplier-portal)(.*)',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
      // Static files - aggressive caching
      {
        source: '/images/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // API routes - no cache to ensure fresh data
      {
        source: '/api/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
        ],
      },
    ];
  },

  // Experimental features for enterprise-level performance
  experimental: {
    // CSS Optimization (requires 'critters' package)
    optimizeCss: true,
    optimizePackageImports: [
      'lucide-react',
      'recharts',
      '@supabase/supabase-js',
      'framer-motion'
    ],
  },
};

module.exports = nextConfig;