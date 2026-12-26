import type { Metadata } from 'next';
import Link from 'next/link';
import { PastEventCard } from '@/components/tt/past-event-card';
import { BRAND } from '@/lib/brand';
import { getSiteContent, upcomingEvents } from '@/lib/content';
import { PAST_EVENTS } from '@/lib/events';
import '../../tt-events.css';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Events',
  description: `What's on at ${BRAND.longName}, and the nights we have already hosted: DJs, after parties and live football in ${BRAND.place}.`,
  alternates: { canonical: '/events' },
};

export default async function EventsPage() {
  const upcoming = upcomingEvents((await getSiteContent()).events);
  return (
    <section className="tt-section">
      <div className="container">
        <span className="tt-eyebrow">Events</span>
        <h1 className="ev-title">Nights at {BRAND.name}</h1>
        {upcoming.length > 0 && <p className="muted"><Link className="tt-link" href="/#whats-on">See what&rsquo;s coming up →</Link></p>}
        <h2 className="ev-sub">Past nights</h2>
        <div className="ev-past">{PAST_EVENTS.map((e) => <PastEventCard key={e.slug} e={e} />)}</div>
      </div>
    </section>
  );
}
