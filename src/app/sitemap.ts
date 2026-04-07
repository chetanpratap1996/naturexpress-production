import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://eudr.naturexpress.in'
  return [
    { url: `${base}/`,        lastModified: new Date('2026-03-01'), changeFrequency: 'monthly',  priority: 1 },
    { url: `${base}/about`,   lastModified: new Date('2026-03-01'), changeFrequency: 'monthly',  priority: 0.9 },
    { url: `${base}/pricing`, lastModified: new Date('2026-03-01'), changeFrequency: 'monthly',  priority: 0.9 },
    { url: `${base}/blog`,    lastModified: new Date('2026-03-18'), changeFrequency: 'weekly',   priority: 0.8 },
    { url: `${base}/contact`, lastModified: new Date('2026-03-01'), changeFrequency: 'yearly',   priority: 0.7 },
    { url: `${base}/signup`,  lastModified: new Date('2026-03-01'), changeFrequency: 'yearly',   priority: 0.7 },
    { url: `${base}/terms`,   lastModified: new Date('2026-03-01'), changeFrequency: 'yearly',   priority: 0.4 },
    { url: `${base}/privacy`, lastModified: new Date('2026-03-01'), changeFrequency: 'yearly',   priority: 0.4 },
    { url: `${base}/refund`,  lastModified: new Date('2026-03-01'), changeFrequency: 'yearly',   priority: 0.3 },
    {
      url: `${base}/blog/eudr-compliance-indian-coffee-exporters-2026`,
      lastModified: new Date('2026-03-18'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ]
}
