import { MetadataRoute } from 'next';

// ── Blog posts: add the slug here when a new src/app/blog/[slug]/page.tsx is created.
// Do NOT fetch from the DB — blog posts are static page files, not DB-rendered routes.
// A DB slug with no matching page.tsx file will 404 and poison the sitemap.
const BLOG_SLUGS: { slug: string; lastModified: string }[] = [
  { slug: 'eudr-compliance-indian-coffee-exporters-2026', lastModified: '2026-03-18' },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://eudr.naturexpress.in';
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`,        lastModified: now, changeFrequency: 'monthly', priority: 1.0 },
    { url: `${base}/about`,   lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/pricing`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/blog`,    lastModified: now, changeFrequency: 'weekly',  priority: 0.8 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: 'yearly',  priority: 0.7 },
    { url: `${base}/signup`,  lastModified: now, changeFrequency: 'yearly',  priority: 0.7 },
    { url: `${base}/terms`,   lastModified: now, changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/refund`,  lastModified: now, changeFrequency: 'yearly',  priority: 0.3 },
  ];

  const blogRoutes: MetadataRoute.Sitemap = BLOG_SLUGS.map(({ slug, lastModified }) => ({
    url: `${base}/blog/${slug}`,
    lastModified: new Date(lastModified),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...blogRoutes];
}
