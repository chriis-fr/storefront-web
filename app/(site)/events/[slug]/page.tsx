/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BRAND, instagram } from '@/lib/brand';
import { eventJsonLd, getPastEvent, PAST_EVENTS } from '@/lib/events';
import { jsonLd } from '@/lib/seo';
import '../../../tt-events.css';

export const dynamicParams = false;
export const generateStaticParams = () => PAST_EVENTS.map((e) => ({ slug: e.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = getPastEvent((await params).slug);
  if (!e) return {};
  // The poster is the picture people see when the link is shared.
  const image = { url: `/tt/events/${e.poster}.jpg`, width: 1080, height: 1350, alt: e.posterAlt };
  return {
    title: e.title,
    description: e.summary,
    alternates: { canonical: `/events/${e.slug}` },
    openGraph: { title: `${e.title} | ${BRAND.longName}`, description: e.summary, url: `/events/${e.slug}`, siteName: BRAND.longName, images: [image], locale: 'en_KE', type: 'article' },
    twitter: { card: 'summary_large_image', title: e.title, description: e.summary, images: [image] },
  };
}

export default async function EventPage({ params }: Props) {
  const e = getPastEvent((await params).slug);
  if (!e) notFound();
  return (
    <section className="tt-section">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(eventJsonLd(e))} />
      <div className="container ev-page">
        <img src={`/tt/events/${e.poster}-1080.webp`} srcSet={`/tt/events/${e.poster}-480.webp 480w, /tt/events/${e.poster}-1080.webp 1080w`} sizes="(max-width: 860px) 92vw, 520px" alt={e.posterAlt} width={1080} height={1350} fetchPriority="high" />
        <div>
          <span className="tt-eyebrow">Past night</span>
          <h1 className="ev-title">{e.title}</h1>
          <p className="tt-event__time">{e.when}</p>
          {e.body.map((p) => <p key={p} className="muted">{p}</p>)}
          <ul className="ev-nights">
            {e.nights.map((n) => <li key={n.date}><span>{n.day}, {n.date}</span><strong>{n.dj}</strong></li>)}
          </ul>
          <div className="ev-ctas">
            <Link href="/menu" className="button">See the menu</Link>
            <Link href="/events" className="button secondary">All events</Link>
          </div>
          {instagram && <p><a className="tt-link" href={instagram.url} target="_blank" rel="noopener noreferrer">Follow @{instagram.handle} →</a></p>}
        </div>
      </div>
    </section>
  );
}
