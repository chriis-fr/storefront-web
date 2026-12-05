import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const url = siteUrl();
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Private or per-guest pages: nothing for a search engine there.
      disallow: ['/api/', '/cart', '/checkout', '/account', '/orders', '/offline'],
    },
    sitemap: `${url}/sitemap.xml`,
    host: url,
  };
}
