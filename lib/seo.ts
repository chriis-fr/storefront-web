// Search: everything about the venue points at Triple Two Loresho (this site), with the
// "Powered by Chains ERP" credit. Structured data (schema.org JSON-LD) lets Google show the
// venue, its menu, prices, hours and Instagram for searches like "Triple Two Loresho".
import { BRAND, instagram } from '@/lib/brand';
import type { OpeningHours } from '@/lib/content';
import type { MenuTab } from '@/lib/menu/build';

export function siteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').trim().replace(/\/$/, '');
  return /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
}

export const CHAINS = { name: 'Chains ERP', url: 'https://chains-erp.com', logo: '/chainsnobg.png' };

/** Names people search for, all answered by this site. */
export const SEARCH_NAMES = ['Triple Two Loresho', 'Triple Two', 'TripleTwo', 'Triple 2 Loresho', '222 Loresho', '222 Triple Two'];

export const SEO_KEYWORDS = [
  ...SEARCH_NAMES,
  'Triple Two Loresho menu', 'restaurant Loresho', 'bar Loresho', 'nyama choma Loresho', 'Loresho Nairobi',
  'restaurant Nairobi', 'bar Nairobi', 'cocktails Loresho', 'whisky bar Nairobi', 'pool table bar Nairobi',
  'private dining Loresho', 'birthday venue Loresho', 'party venue Nairobi', 'after party Nairobi', 'Triple Two events',
];

const DAYS: Record<string, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
const ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/** "Mon – Thu" + 07:00–23:00 → schema.org OpeningHoursSpecification. */
function openingHours(hours: OpeningHours[]) {
  return hours.flatMap((h) => {
    const parts = h.days.toLowerCase().split(/\s*[–-]\s*/).map((p) => p.trim().slice(0, 3));
    const a = ORDER.indexOf(parts[0]);
    const b = parts[1] ? ORDER.indexOf(parts[1]) : a;
    if (a < 0 || b < 0) return [];
    return [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ORDER.slice(a, b + 1).map((d) => DAYS[d]), opens: h.open, closes: h.close }];
  });
}

/** The venue: a restaurant and bar in Loresho. */
export function venueJsonLd(opts: { hours?: OpeningHours[]; photos?: string[] } = {}) {
  const url = siteUrl();
  const abs = (p: string) => (p.startsWith('http') ? p : `${url}${p}`);
  return {
    '@context': 'https://schema.org',
    '@type': ['Restaurant', 'BarOrPub'],
    '@id': `${url}/#venue`,
    name: BRAND.longName,
    alternateName: SEARCH_NAMES.filter((n) => n !== BRAND.longName),
    description: BRAND.intro,
    url,
    logo: abs(BRAND.logo.icon),
    image: [abs('/tt/hero-bar-1400.webp'), ...(opts.photos ?? []).map(abs)],
    address: {
      '@type': 'PostalAddress',
      streetAddress: BRAND.address,
      addressLocality: 'Loresho',
      addressRegion: 'Nairobi',
      addressCountry: 'KE',
    },
    ...(BRAND.phones[0] ? { telephone: BRAND.phones[0] } : {}),
    ...(BRAND.email ? { email: BRAND.email } : {}),
    servesCuisine: ['Kenyan', 'Nyama choma', 'Grill', 'Burgers', 'Fresh juices'],
    priceRange: 'KSh',
    currenciesAccepted: 'KES',
    paymentAccepted: 'M-Pesa, Cash, Card',
    hasMenu: `${url}/menu`,
    acceptsReservations: true,
    ...(opts.hours?.length ? { openingHoursSpecification: openingHours(opts.hours) } : {}),
    sameAs: BRAND.socials.map((s) => s.url),
  };
}

export function websiteJsonLd() {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${url}/#website`,
    name: BRAND.longName,
    alternateName: SEARCH_NAMES.filter((n) => n !== BRAND.longName),
    url,
    about: { '@id': `${url}/#venue` },
    publisher: { '@id': `${url}/#venue` },
    // The website, menu and till run on Chains ERP.
    creator: { '@type': 'Organization', '@id': `${CHAINS.url}/#organization`, name: CHAINS.name, url: CHAINS.url, logo: `${url}${CHAINS.logo}` },
  };
}

/** One menu section with its items and till prices (KES), for a category page. */
export function menuSectionJsonLd(tab: MenuTab) {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'MenuSection',
    name: tab.name,
    url: `${url}/menu/${tab.id}`,
    isPartOf: { '@type': 'Menu', name: `${BRAND.longName} menu`, url: `${url}/menu` },
    hasMenuItem: tab.items.slice(0, 120).map((i) => {
      const priced = i.prices.filter((p) => p.price != null && !p.soldOut);
      return {
        '@type': 'MenuItem',
        name: i.name,
        ...(i.description ? { description: i.description } : {}),
        ...(i.image && !i.imageGeneric ? { image: i.image.startsWith('http') ? i.image : `${url}${i.image}` } : {}),
        ...(priced.length
          ? { offers: priced.map((p) => ({ '@type': 'Offer', price: p.price, priceCurrency: 'KES', ...(p.label ? { name: p.label } : {}) })) }
          : {}),
      };
    }),
  };
}

export function menuJsonLd(tabs: MenuTab[]) {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    name: `${BRAND.longName} menu`,
    url: `${url}/menu`,
    inLanguage: 'en',
    hasMenuSection: tabs.map((t) => ({ '@type': 'MenuSection', name: t.name, url: `${url}/menu/${t.id}` })),
    mainEntityOfPage: { '@id': `${url}/#venue` },
  };
}

/** Safe JSON for a <script type="application/ld+json"> (no closing-tag injection). */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') };
}
