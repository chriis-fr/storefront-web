/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import type { PastEvent } from '@/lib/events';

export function PastEventCard({ e }: { e: PastEvent }) {
  return (
    <Link href={`/events/${e.slug}`} className="ev-card">
      <img src={`/tt/events/${e.poster}-480.webp`} alt={e.posterAlt} width={480} height={600} loading="lazy" decoding="async" />
      <div>
        <span className="tt-event__time">{e.when}</span>
        <h3>{e.title}</h3>
        <p className="muted">{e.summary}</p>
        <span className="tt-link">See the night →</span>
      </div>
    </Link>
  );
}
