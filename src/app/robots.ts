import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/home', '/login', '/signup', '/upgrade', '/verify', '/blog'],
        disallow: [
          '/dashboard',
          '/shipments',
          '/farmers',
          '/dds',
          '/suppliers',
          '/team',
          '/settings',
          '/api/',
          '/auth/callback',
          '/supplier-portal',
        ],
      },
    ],
    sitemap: 'https://eudr.naturexpress.in/sitemap.xml',
  };
}
