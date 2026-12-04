/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { MessageCircle, Phone, MapPin } from 'lucide-react';
import { BRAND, telHref, whatsappLink } from '@/lib/brand';
import { getRoomRates } from '@/lib/rooms';
import '../../tt-rooms.css';

// Rates come from the till; refreshed at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Rooms',
  description: `Stay at ${BRAND.longName}: clean double rooms with an en-suite shower, kitchenette, TV and desk, with breakfast if you like, a step from the bar and kitchen in ${BRAND.place}.`,
  alternates: { canonical: '/rooms' },
};

// Triple Two's own photos of a room (public/tt/rooms).
const PHOTOS = [
  { src: 'room-bed', alt: 'Double bed with a wooden headboard and fresh linen' },
  { src: 'room-kitchenette', alt: 'Kitchenette with sink, microwave, fridge and kettle' },
  { src: 'room-shower', alt: 'En-suite walk-in shower' },
  { src: 'room-tv', alt: 'Wall-mounted TV, desk and phone' },
  { src: 'room-mirror', alt: 'Lit round mirror in the bathroom' },
  { src: 'room-suite', alt: 'The room from the door, with the kitchenette beyond' },
];

const FEATURES = ['Double bed, fresh linen and towels', 'En-suite walk-in shower', 'Kitchenette: sink, microwave, fridge, kettle', 'Wall TV, desk and phone', 'Breakfast from our kitchen', 'Our bar and kitchen a step away'];

export default async function RoomsPage() {
  const rates = await getRoomRates();
  const book = whatsappLink(`Hi ${BRAND.name}, I'd like to book a room for `);
  const phone = BRAND.phones[0];
  const from = rates.find((r) => r.id === 'night')?.price;

  return (
    <>
      <section className="rm-hero">
        <img src={`/tt/rooms/${PHOTOS[0].src}-720.webp`} srcSet={`/tt/rooms/${PHOTOS[0].src}-480.webp 480w, /tt/rooms/${PHOTOS[0].src}-720.webp 720w`} sizes="(max-width: 860px) 100vw, 50vw" alt={PHOTOS[0].alt} fetchPriority="high" />
        <div className="rm-hero__copy">
          <span className="tt-eyebrow">Stay at Triple Two</span>
          <h1>Rooms</h1>
          <p>Clean, quiet double rooms with their own shower and kitchenette, a step from our kitchen and bar. Stay the night, add breakfast, or book a desk for the day.</p>
          {from != null && <p className="rm-from">From KSh {from.toLocaleString('en-KE')} a night</p>}
          <div className="rm-ctas">
            {book && <a className="button" href={book} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> Book on WhatsApp</a>}
            {phone && <a className="button secondary" href={telHref(phone)}><Phone size={16} /> Call to book</a>}
            {!book && !phone && <Link className="button" href="/#visit"><MapPin size={16} /> Find us</Link>}
          </div>
        </div>
      </section>

      <section className="tt-section">
        <div className="container">
          <div className="tt-section__head">
            <div>
              <span className="tt-eyebrow">The room</span>
              <h2>Everything you need for the night</h2>
            </div>
          </div>
          <div className="rm-gallery">
            {PHOTOS.slice(1).map((p) => (
              <img key={p.src} src={`/tt/rooms/${p.src}-480.webp`} srcSet={`/tt/rooms/${p.src}-480.webp 480w, /tt/rooms/${p.src}-720.webp 720w`} sizes="(max-width: 640px) 50vw, 20vw" alt={p.alt} loading="lazy" decoding="async" />
            ))}
          </div>
          <ul className="rm-features">{FEATURES.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
      </section>

      <section className="tt-section tt-section--alt" id="rates">
        <div className="container">
          <div className="tt-section__head">
            <div>
              <span className="tt-eyebrow">Rates</span>
              <h2>Stay with us</h2>
            </div>
          </div>
          <ul className="rm-rates">
            {rates.map((r) => (
              <li key={r.id}>
                <div>
                  <strong>{r.label}</strong>
                  <span>{r.detail}</span>
                </div>
                <em>{r.price != null ? `KSh ${r.price.toLocaleString('en-KE')}` : 'Ask us'}</em>
              </li>
            ))}
          </ul>
          <p className="muted rm-note">Rates as charged at our till. Book on WhatsApp or by phone; pay when you check in.</p>
        </div>
      </section>
    </>
  );
}
