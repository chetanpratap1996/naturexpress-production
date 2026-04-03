import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/about', '/pricing', '/contact', '/terms', '/privacy', '/refund', '/signup'],
        disallow: [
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
          '/upgrade',
          '/plans',
          '/satellite',
          '/documents',
          '/assessment',
          '/results',
          '/profile',
        ],
      },
    ],
    sitemap: 'https://eudr.naturexpress.in/sitemap.xml',
  };
}
