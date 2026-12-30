import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://eudr.naturexpress.in';
  const intlAlternates = {
    languages: {
      'x-default': `${base}/`,
      en: `${base}/`,
      'de-DE': `${base}/de`,
      'it-IT': `${base}/it`,
      'nl-NL': `${base}/nl`,
    },
  };

  return [
    { url: `${base}/`, lastModified: new Date('2026-12-30'), changeFrequency: 'weekly', priority: 1, alternates: intlAlternates },
    { url: `${base}/de`, lastModified: new Date('2026-12-30'), changeFrequency: 'weekly', priority: 1, alternates: intlAlternates },
    { url: `${base}/it`, lastModified: new Date('2026-12-30'), changeFrequency: 'weekly', priority: 1, alternates: intlAlternates },
    { url: `${base}/nl`, lastModified: new Date('2026-12-30'), changeFrequency: 'weekly', priority: 1, alternates: intlAlternates },
    { url: `${base}/check`, lastModified: new Date('2026-12-30'), changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/tools/geojson-fixer`, lastModified: new Date('2026-12-30'), changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/passport/demo`, lastModified: new Date('2026-12-30'), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/research`, lastModified: new Date('2026-12-30'), changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/research/dirty-gps-test`, lastModified: new Date('2026-12-30'), changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/research/ai-visibility-index`, lastModified: new Date('2026-12-30'), changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/research/data-quality-standard`, lastModified: new Date('2026-12-30'), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/re-export`, lastModified: new Date('2026-12-30'), changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/re-export/y188-vs-y196`, lastModified: new Date('2026-12-30'), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/re-export/netherlands`, lastModified: new Date('2026-12-30'), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/re-export/belgium`, lastModified: new Date('2026-12-30'), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/re-export/methodology`, lastModified: new Date('2026-12-30'), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/about`, lastModified: new Date('2026-03-01'), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/pricing`, lastModified: new Date('2026-03-01'), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/blog`, lastModified: new Date('2026-03-18'), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/contact`, lastModified: new Date('2026-03-01'), changeFrequency: 'yearly', priority: 0.7 },
    { url: `${base}/signup`, lastModified: new Date('2026-03-01'), changeFrequency: 'yearly', priority: 0.7 },
    { url: `${base}/terms`, lastModified: new Date('2026-03-01'), changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/privacy`, lastModified: new Date('2026-03-01'), changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/refund`, lastModified: new Date('2026-03-01'), changeFrequency: 'yearly', priority: 0.3 },
    {
      url: `${base}/blog/eudr-compliance-indian-coffee-exporters-2026`,
      lastModified: new Date('2026-03-18'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ];
}
