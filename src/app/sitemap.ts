import { MetadataRoute } from 'next';

// Force static generation — no dynamic dependencies, no serverless cold-start risk.
// ISR: Next.js will regenerate the sitemap at most once every 24 hours.
export const revalidate = 86400;

// ── Blog posts: add the slug here when a new src/app/blog/[slug]/page.tsx is created.
// Do NOT fetch from the DB — blog posts are static page files, not DB-rendered routes.
// A DB slug with no matching page.tsx file will 404 and poison the sitemap.
const BLOG_SLUGS: { slug: string; lastModified: string }[] = [
  { slug: 'eudr-compliance-indian-coffee-exporters-2026', lastModified: '2026-03-18' },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://eudr.naturexpress.in';

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`,        lastModified: new Date('2026-01-01'), changeFrequency: 'monthly', priority: 1.0 },
    { url: `${base}/about`,   lastModified: new Date('2026-01-01'), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/pricing`, lastModified: new Date('2026-01-01'), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/blog`,    lastModified: new Date('2026-01-01'), changeFrequency: 'weekly',  priority: 0.8 },
    { url: `${base}/contact`, lastModified: new Date('2026-01-01'), changeFrequency: 'yearly',  priority: 0.7 },
    { url: `${base}/signup`,  lastModified: new Date('2026-01-01'), changeFrequency: 'yearly',  priority: 0.7 },
    { url: `${base}/terms`,   lastModified: new Date('2026-01-01'), changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/privacy`, lastModified: new Date('2026-01-01'), changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/refund`,  lastModified: new Date('2026-01-01'), changeFrequency: 'yearly',  priority: 0.3 },
  ];

  const blogRoutes: MetadataRoute.Sitemap = BLOG_SLUGS.map(({ slug, lastModified }) => ({
    url: `${base}/blog/${slug}`,
    lastModified: new Date(lastModified),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...blogRoutes];
}
