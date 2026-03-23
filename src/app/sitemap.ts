import { MetadataRoute } from 'next';
import { createClient } from '@supabase/supabase-js';

// ── Service-role client (server only, never sent to browser) ──────────────────
// Falls back gracefully if env vars aren't set at build time
function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = 'https://eudr.naturexpress.in';
  const now = new Date();

  // ── Static public routes ───────────────────────────────────────────────────
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`,        lastModified: now, changeFrequency: 'monthly', priority: 1.0 },
    { url: `${base}/home`,    lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/signup`,  lastModified: now, changeFrequency: 'yearly',  priority: 0.8 },
    { url: `${base}/upgrade`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/login`,   lastModified: now, changeFrequency: 'yearly',  priority: 0.7 },
    { url: `${base}/blog`,    lastModified: now, changeFrequency: 'weekly',  priority: 0.7 },
    { url: `${base}/verify`,  lastModified: now, changeFrequency: 'yearly',  priority: 0.6 },
  ];

  // ── Dynamic blog post routes (live from DB) ────────────────────────────────
  const supabase = getSupabase();
  let blogRoutes: MetadataRoute.Sitemap = [];

  if (supabase) {
    try {
      const { data } = await supabase
        .from('blog_posts')
        .select('slug, updated_at')
        .eq('published', true)
        .order('published_at', { ascending: false });

      if (data) {
        blogRoutes = data.map((post) => ({
          url: `${base}/blog/${post.slug}`,
          lastModified: post.updated_at ? new Date(post.updated_at) : now,
          changeFrequency: 'monthly' as const,
          priority: 0.6,
        }));
      }
    } catch {
      // Silently degrade — static routes still served
    }
  }

  return [...staticRoutes, ...blogRoutes];
}
