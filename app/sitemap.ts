import type { MetadataRoute } from 'next';
import { getMenu } from '@/lib/menu/source';
import { siteUrl } from '@/lib/seo';
import { PAST_EVENTS } from '@/lib/events';

// Rebuilt hourly: at image build time the till can't be reached, so the drinks pages were missing.
export const revalidate = 3600;

// Every page worth finding: the home page, the menu and each of its sections. Only pages
// that exist are listed, so a search never leads to a dead link.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = siteUrl();
  const now = new Date();
  const menu = await getMenu().catch(() => null);
  return [
    { url, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${url}/menu`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    ...(menu?.tabs ?? []).map((t) => ({ url: `${url}/menu/${t.id}`, lastModified: now, changeFrequency: 'daily' as const, priority: 0.7 })),
    { url: `${url}/rooms`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${url}/events`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    ...PAST_EVENTS.map((e) => ({ url: `${url}/events/${e.slug}`, lastModified: new Date(e.end), changeFrequency: 'yearly' as const, priority: 0.5 })),
    { url: `${url}/search`, lastModified: now, changeFrequency: 'weekly', priority: 0.5 },
    { url: `${url}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.1 },
    { url: `${url}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.1 },
  ];
}
