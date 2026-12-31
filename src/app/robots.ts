import type { MetadataRoute } from 'next';

const ALLOW_PUBLIC = [
  '/',
  '/de',
  '/it',
  '/nl',
  '/check',
  '/re-export',
  '/tools/geojson-fixer',
  '/passport/demo',
  '/research',
  '/about',
  '/pricing',
  '/blog',
  '/contact',
  '/terms',
  '/privacy',
  '/refund',
  '/signup',
  '/llms.txt',
  '/llms-full.txt',
];

const DISALLOW_PRIVATE = [
  '/dashboard',
  '/shipments',
  '/farmers',
  '/dds',
  '/suppliers',
  '/team',
  '/settings',
  '/login',
  '/api/',
  '/auth/',
  '/supplier-portal',
  '/plans',
  '/satellite',
  '/documents',
  '/assessment',
  '/results',
  '/profile',
  '/admin',
  '/autonomous',
  '/field-capture',
  '/pre-purchase',
  '/aggregators',
  '/upgrade',
  '/collect/',
  '/kisan/',
  '/shark',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ALLOW_PUBLIC,
        disallow: DISALLOW_PRIVATE,
      },
      // Explicit AI search & citation crawler permissions
      {
        userAgent: [
          'OAI-SearchBot',
          'GPTBot',
          'ChatGPT-User',
          'ClaudeBot',
          'Claude-SearchBot',
          'PerplexityBot',
          'Google-Extended',
        ],
        allow: ALLOW_PUBLIC,
        disallow: DISALLOW_PRIVATE,
      },
    ],
    sitemap: 'https://eudr.naturexpress.in/sitemap.xml',
  };
}
