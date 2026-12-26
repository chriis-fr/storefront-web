// Nights we have already hosted, kept on the site for the record. Upcoming events come from
// the duka bot (/event) and disappear once their date passes; the ones worth keeping go here,
// with their poster in public/tt/events/<poster>-{480,1080}.webp and <poster>.jpg (for sharing).
import { BRAND } from '@/lib/brand';
import { siteUrl } from '@/lib/seo';

export type PastEvent = {
  slug: string;
  title: string;
  /** First and last night, YYYY-MM-DD. */
  start: string;
  end: string;
  when: string;
  summary: string;
  body: string[];
  nights: { day: string; date: string; dj: string }[];
  poster: string;
  posterAlt: string;
};

export const PAST_EVENTS: PastEvent[] = [
  {
    slug: 'love-protest-after-party',
    title: 'Love + Protest: the after party',
    start: '2026-12-19',
    end: '2026-12-20',
    when: '19 – 20 December 2026, from 8pm',
    summary: 'Two nights at Triple Two Loresho after Eric Wainaina’s Love + Protest show at Jain Bhavan, with DJ Gich and AN21 on the decks.',
    body: [
      'Eric Wainaina’s Love + Protest played at Jain Bhavan, and Triple Two in Loresho hosted the after party: two nights, from 8pm, for everyone who wasn’t ready to go home.',
      'DJ Gich was on the decks on Saturday and AN21 on Sunday, with buckets on ice and nyama off the fire.',
    ],
    nights: [
      { day: 'Saturday', date: '19 December', dj: 'DJ Gich' },
      { day: 'Sunday', date: '20 December', dj: 'AN21' },
    ],
    poster: 'love-protest-after-party',
    posterAlt: 'Poster for the Love + Protest after party at Triple Two Loresho, 19 and 20 December, with DJ Gich and AN21',
  },
];

export const getPastEvent = (slug: string) => PAST_EVENTS.find((e) => e.slug === slug) ?? null;

export function eventJsonLd(e: PastEvent) {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'MusicEvent',
    name: e.title,
    description: e.summary,
    url: `${url}/events/${e.slug}`,
    image: [`${url}/tt/events/${e.poster}.jpg`],
    startDate: e.start,
    endDate: e.end,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'BarOrPub',
      '@id': `${url}/#venue`,
      name: BRAND.longName,
      address: { '@type': 'PostalAddress', streetAddress: BRAND.address, addressLocality: 'Loresho', addressRegion: 'Nairobi', addressCountry: 'KE' },
    },
    organizer: { '@type': 'Organization', name: BRAND.longName, url },
    performer: e.nights.map((n) => ({ '@type': 'PerformingGroup', name: n.dj })),
  };
}
