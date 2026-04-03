import { MetadataRoute } from 'next';
import { statSync } from 'fs';
import { join } from 'path';

// ISR: regenerate at most once every 24 hours.
export const revalidate = 86400;

// Returns the filesystem mtime of the page file, falling back to now.
// On Vercel, mtime reflects the deployment timestamp for that file — accurate
// enough for lastmod and avoids stale hardcoded dates.
function pageDate(appRelativePath: string): Date {
  try {
    return statSync(join(process.cwd(), 'src/app', appRelativePath, 'page.tsx')).mtime;
  } catch {
    return new Date();
  }
}

// ── Blog posts: add the slug here when a new src/app/blog/[slug]/page.tsx is created.
// Do NOT fetch from the DB — blog posts are static page files, not DB-rendered routes.
// A DB slug with no matching page.tsx file will 404 and poison the sitemap.
const BLOG_SLUGS: string[] = [
  'eudr-compliance-indian-coffee-exporters-2026',
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://eudr.naturexpress.in';

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`,        lastModified: pageDate('.'),       changeFrequency: 'monthly', priority: 1.0 },
    { url: `${base}/about`,   lastModified: pageDate('about'),   changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/pricing`, lastModified: pageDate('pricing'), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/contact`, lastModified: pageDate('contact'), changeFrequency: 'yearly',  priority: 0.7 },
    { url: `${base}/signup`,  lastModified: pageDate('signup'),  changeFrequency: 'yearly',  priority: 0.7 },
    { url: `${base}/terms`,   lastModified: pageDate('terms'),   changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/privacy`, lastModified: pageDate('privacy'), changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/refund`,  lastModified: pageDate('refund'),  changeFrequency: 'yearly',  priority: 0.3 },
  ];

  const blogRoutes: MetadataRoute.Sitemap = BLOG_SLUGS.map((slug) => ({
    url: `${base}/blog/${slug}`,
    lastModified: pageDate(`blog/${slug}`),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...blogRoutes];
}
