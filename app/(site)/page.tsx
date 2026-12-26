/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { ArrowRight, Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ProductGrid } from '@/components/catalog/product-grid';
import { SpecialCard } from '@/components/tt/menu-parts';
import { CategoryGrid } from '@/components/tt/category-tiles';
import { SocialIcon } from '@/components/tt/social-icon';
import { browseProducts } from '@/lib/provider';
import { getMenu } from '@/lib/menu/source';
import { currentSpecials, getSiteContent, nairobiToday, upcomingEvents, type OpeningHours } from '@/lib/content';
import type { Metadata } from 'next';
import { BRAND, instagram, telHref, whatsappLink } from '@/lib/brand';
import { PastEventCard } from '@/components/tt/past-event-card';
import { PAST_EVENTS } from '@/lib/events';
import '../tt-events.css';
import { jsonLd, SEO_KEYWORDS, venueJsonLd, websiteJsonLd } from '@/lib/seo';

export const revalidate = 60;

// The page "Triple Two Loresho" searches should land on.
export const metadata: Metadata = {
  title: { absolute: `${BRAND.longName} | Restaurant, Bar & Nyama Choma in Loresho, Nairobi` },
  description: `${BRAND.longName}: nyama choma, burgers, fresh juices, cocktails and a full bar in Loresho, Nairobi. See the menu with prices, today's specials and how to find us.`,
  keywords: SEO_KEYWORDS,
  alternates: { canonical: '/' },
  openGraph: {
    title: BRAND.longName,
    description: 'Kitchen, bar and nyama choma in Loresho, Nairobi. Menu, specials and directions.',
    url: '/',
    siteName: BRAND.longName,
    images: [{ url: '/tt/hero-bar-1400.webp', width: 1400, alt: 'The bar at Triple Two Loresho' }],
    locale: 'en_KE',
    type: 'website',
  },
  creator: 'Chains ERP',
  publisher: BRAND.longName,
};

// Triple Two's own photos of the venue (public/tt/photos, made by scripts/brand/make-assets.mjs).
const SPACES: { photo: string; title: string; line: string; alt: string; href?: string }[] = [
  { photo: 'lounge', title: 'The lounge', line: 'High tables, low lights, the bar close by', alt: 'The lounge with high tables and the bar' },
  { photo: 'pool-table', title: 'Pool & games', line: 'A table that never stays empty for long', alt: 'Guests playing pool under the lamps' },
  { photo: 'terrace', title: 'The terrace', line: 'Barrel tables and fresh air', alt: 'Outdoor terrace with barrel tables' },
  { photo: 'courtyard', title: 'The courtyard', line: 'String lights and evenings outside', alt: 'The courtyard at night under string lights' },
  { photo: 'bespoke', title: 'Bespoke', line: 'One long table, all yours', alt: 'A long table dressed in white and gold for a private party', href: '#bespoke' },
];

const BESPOKE_PHOTOS = [
  { photo: 'bespoke-table', alt: 'The long table with a gold runner, petals and green stools' },
  { photo: 'bespoke-setting', alt: 'Places set along the table, with the lit bar behind' },
  { photo: 'bespoke-window', alt: 'The table laid for a party by the tall windows' },
  { photo: 'bespoke-places', alt: 'Plates, roses and petals on the gold runner' },
];

// Menu sections featured on the home page, in this order (only those that exist).
const FEATURED_TABS = ['flames', 'mains', 'burgers', 'cocktails', 'juices', 'whisky', 'wine', 'smoothies', 'seafood'];

/** "Mon – Thu" style rows → the row that covers today, if the days can be read. */
function hoursToday(hours: OpeningHours[]) {
  const order = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const { day } = nairobiToday();
  const idx = order.indexOf(day);
  for (const h of hours) {
    const parts = h.days.toLowerCase().split(/\s*[–-]\s*/).map((p) => p.trim().slice(0, 3));
    const a = order.indexOf(parts[0]);
    const b = parts[1] ? order.indexOf(parts[1]) : a;
    if (a >= 0 && b >= 0 && idx >= a && idx <= b) return h;
  }
  return null;
}

export default async function HomePage() {
  const [content, menu, products] = await Promise.all([
    getSiteContent(),
    getMenu(),
    browseProducts({ limit: 8 }).then((r) => r.products).catch(() => []),
  ]);
  const specials = currentSpecials(content.specials);
  const events = upcomingEvents(content.events).slice(0, 4);
  const today = hoursToday(content.hours);
  const book = whatsappLink(`Hi ${BRAND.name}, I'd like to book a table for `);
  const bespoke = whatsappLink(`Hi ${BRAND.name}, I'd like to plan a bespoke night for `);
  const tabs = FEATURED_TABS.map((id) => menu.tabs.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => !!t).slice(0, 8);
  const dishCount = menu.tabs.reduce((n, t) => n + t.items.length, 0);

  const photos = ['/tt/photos/lounge-960.webp', '/tt/photos/terrace-960.webp', '/tt/photos/back-bar-960.webp', '/tt/photos/pool-table-960.webp', '/tt/photos/courtyard-960.webp', '/tt/photos/bespoke-table-960.webp'];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(venueJsonLd({ hours: content.hours, photos }))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(websiteJsonLd())} />
      {/* ── Hero ── */}
      <section className="tt-hero">
        <img className="tt-hero__img" src={BRAND.hero.src} srcSet={BRAND.hero.srcSet} sizes="(max-width: 860px) 100vw, 48vw" alt={BRAND.hero.alt} fetchPriority="high" />
        <div className="tt-hero__scrim" />
        <div className="container tt-hero__inner">
          <div className="tt-hero__copy">
            <img className="tt-hero__logo" src={BRAND.logo.white} alt={BRAND.longName} width={180} height={180} />
            <span className="tt-eyebrow">{BRAND.tagline}</span>
            <h1>Good food, cold drinks, warm lights.</h1>
            <p>{BRAND.intro}</p>
            <div className="tt-hero__ctas">
              <Link href="/menu" className="button">View the menu <ArrowRight size={16} /></Link>
              <Link href="/search" className="button secondary">Order online</Link>
              {book && <a href={book} className="button ghost" target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> Book a table</a>}
            </div>
            <ul className="tt-hero__facts">
              {today && <li><Clock size={15} /> Open today {today.open} – {today.close}</li>}
              <li><MapPin size={15} /> <a href={BRAND.mapsUrl} target="_blank" rel="noopener noreferrer">{BRAND.address}</a></li>
              {BRAND.phones[0] && <li><Phone size={15} /> <a href={telHref(BRAND.phones[0])}>{BRAND.phones[0]}</a></li>}
            </ul>
          </div>
        </div>
      </section>

      {/* ── Specials ── */}
      <section className="tt-section" id="specials">
        <div className="container">
          <div className="tt-section__head">
            <div>
              <span className="tt-eyebrow">On now</span>
              <h2>Specials</h2>
            </div>
            {specials.length > 0 && <Link className="button secondary" href="/menu/specials">All specials <ArrowRight size={16} /></Link>}
          </div>
          {specials.length ? (
            <div className="tt-special-grid">{specials.slice(0, 6).map((s) => <SpecialCard key={s.id} s={s} />)}</div>
          ) : (
            <p className="muted tt-empty">
              Daily specials are posted here and on Instagram{instagram ? <> — <a className="tt-link" href={instagram.url} target="_blank" rel="noopener noreferrer">@{instagram.handle}</a></> : null}.
            </p>
          )}
        </div>
      </section>

      {/* ── The menu ── */}
      <section className="tt-section tt-section--alt">
        <div className="container">
          <div className="tt-section__head">
            <div>
              <span className="tt-eyebrow">{dishCount} dishes and drinks</span>
              <h2>Explore the menu</h2>
            </div>
            <Link className="button secondary" href="/menu">Full menu <ArrowRight size={16} /></Link>
          </div>
          <CategoryGrid tabs={tabs} specials={specials.length > 0} />
        </div>
      </section>

      {/* ── 222 Flames feature ── */}
      <section className="tt-split">
        <div className="tt-split__media"><img src="/tt/menu/cat-flames-640.webp" alt="Nyama choma with greens" loading="lazy" /></div>
        <div className="tt-split__copy">
          <span className="tt-eyebrow">222 Flames</span>
          <h2>Nyama choma, done properly</h2>
          <p className="muted">Beef, goat, pork and kienyeji chicken — choma, dry fry or wet fry, by the half or full kilo. Pull up a stool and order another round.</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link href="/menu/flames" className="button">See 222 Flames</Link>
            <Link href="/menu/cocktails" className="button secondary">Bar menu</Link>
          </div>
        </div>
      </section>

      {/* ── Spaces ── */}
      <section className="tt-section">
        <div className="container">
          <div className="tt-section__head">
            <div>
              <span className="tt-eyebrow">Inside and out</span>
              <h2>Pick your spot</h2>
            </div>
          </div>
          <div className="tt-spaces">
            {SPACES.map((s) => (
              <figure key={s.photo} className="tt-space">
                <img src={`/tt/photos/${s.photo}-480.webp`} srcSet={`/tt/photos/${s.photo}-480.webp 480w, /tt/photos/${s.photo}-960.webp 960w`} sizes="(max-width: 640px) 80vw, 25vw" alt={s.alt} loading="lazy" decoding="async" />
                <figcaption><strong>{s.title}</strong><span>{s.line}</span></figcaption>
                {s.href && <a className="tt-space__link" href={s.href} aria-label={`More about ${s.title}`} />}
              </figure>
            ))}
          </div>

          <div className="tt-bespoke" id="bespoke">
            <div>
              <span className="tt-eyebrow">Bespoke</span>
              <h3>Your table, your night</h3>
              <p className="muted">Birthdays, proposals, the whole crew on one long table. We dress it the way you like it, then you pick the rest: the music, the entertainment, something red, and a little flavour in the smoke. Ask us, we&rsquo;ll know what you mean.</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {bespoke && <a href={bespoke} className="button" target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> Plan my night</a>}
                {BRAND.phones[0] && <a className="button secondary" href={telHref(BRAND.phones[0])}><Phone size={16} /> Call us</a>}
              </div>
            </div>
            <div className="tt-bespoke__photos">
              {BESPOKE_PHOTOS.map((p) => (
                <img key={p.photo} src={`/tt/photos/${p.photo}-480.webp`} srcSet={`/tt/photos/${p.photo}-480.webp 480w, /tt/photos/${p.photo}-960.webp 960w`} sizes={p.photo === 'bespoke-table' ? '(max-width: 860px) 92vw, 620px' : '(max-width: 860px) 30vw, 200px'} alt={p.alt} loading="lazy" decoding="async" />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── The bar ── */}
      <section className="tt-split tt-split--flip">
        <div className="tt-split__media"><img src="/tt/photos/back-bar-960.webp" alt="The lit back bar, shelves of spirits and wine" loading="lazy" /></div>
        <div className="tt-split__copy">
          <span className="tt-eyebrow">The bar</span>
          <h2>A wall of good bottles</h2>
          <p className="muted">Whisky by the tot or the bottle, gin and tonics, wine, ice-cold beer and cocktails — every price straight from our till.</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link href="/menu/cocktails" className="button">Cocktails</Link>
            <Link href="/menu/whisky" className="button secondary">Whisky</Link>
          </div>
        </div>
      </section>

      {/* ── What's on ── */}
      <section className="tt-section" id="whats-on">
        <div className="container">
          <div className="tt-section__head">
            <div>
              <span className="tt-eyebrow">Events</span>
              <h2>What&rsquo;s on</h2>
            </div>
          </div>
          {events.length ? (
            <div className="tt-events">
              {events.map((e) => {
                const d = new Date(`${e.date}T12:00:00+03:00`);
                return (
                  <article key={e.id} className="tt-event">
                    <div className="tt-event__date">
                      <span>{d.toLocaleDateString('en-KE', { weekday: 'short', timeZone: 'Africa/Nairobi' })}</span>
                      <strong>{d.toLocaleDateString('en-KE', { day: 'numeric', timeZone: 'Africa/Nairobi' })}</strong>
                      <span>{d.toLocaleDateString('en-KE', { month: 'short', timeZone: 'Africa/Nairobi' })}</span>
                    </div>
                    <div>
                      <h3>{e.title}</h3>
                      {e.time && <p className="tt-event__time">{e.time}</p>}
                      {e.body && <p className="muted">{e.body}</p>}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="tt-whatson-empty">
              <img src="/tt/photos/pool-night-480.webp" alt="Friends playing pool at Triple Two" loading="lazy" decoding="async" />
              <div>
                <h3>Rack them up</h3>
                <p className="muted">The pool table is open and the game is on the big screen. Events and special nights are announced here and on Instagram.</p>
                {instagram && <a className="tt-link" href={instagram.url} target="_blank" rel="noopener noreferrer">Follow @{instagram.handle} →</a>}
              </div>
            </div>
          )}
          {PAST_EVENTS.length > 0 && (
            <>
              <h3 className="ev-sub">Past nights</h3>
              <div className="ev-past">{PAST_EVENTS.slice(0, 2).map((e) => <PastEventCard key={e.slug} e={e} />)}</div>
            </>
          )}
        </div>
      </section>

      {/* ── Order online ── */}
      {products.length > 0 && (
        <section className="tt-section tt-section--alt">
          <div className="container">
            <div className="tt-section__head">
              <div>
                <span className="tt-eyebrow">Delivery &amp; pickup</span>
                <h2>Order online</h2>
              </div>
              <Link className="button secondary" href="/search">Browse all <ArrowRight size={16} /></Link>
            </div>
            <ProductGrid products={products} />
          </div>
        </section>
      )}

      {/* ── Gallery + Instagram ── */}
      <section className="tt-section">
        <div className="container">
          <div className="tt-section__head">
            <div>
              <span className="tt-eyebrow">Inside Triple Two</span>
              <h2>The vibe</h2>
            </div>
            {instagram && (
              <a className="button secondary" href={instagram.url} target="_blank" rel="noopener noreferrer">
                <SocialIcon id="instagram" size={16} /> @{instagram.handle}
              </a>
            )}
          </div>
          {content.gallery.length > 0 ? (
            <div className="tt-gallery">
              {content.gallery.slice(0, 8).map((p, i) => <img key={p.src + i} src={p.src} alt={p.alt ?? ''} loading="lazy" decoding="async" />)}
            </div>
          ) : (
            <p className="muted tt-empty">New photos from the floor go up on Instagram first — follow along for tonight&rsquo;s plates, pours and parties.</p>
          )}
        </div>
      </section>

      {/* ── Visit ── */}
      <section className="tt-section tt-section--alt" id="visit">
        <div className="container tt-visit">
          <div>
            <img className="tt-visit__photo" src="/tt/photos/courtyard-evening-960.webp" alt="Evening in the courtyard under string lights" loading="lazy" decoding="async" />
            <span className="tt-eyebrow">Find us</span>
            <h2>Visit {BRAND.name}</h2>
            <p className="muted" style={{ fontSize: '1.05rem' }}>{BRAND.address}</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
              <a className="button" href={BRAND.mapsUrl} target="_blank" rel="noopener noreferrer"><MapPin size={16} /> Directions</a>
              {BRAND.phones[0] && <a className="button secondary" href={telHref(BRAND.phones[0])}><Phone size={16} /> Call</a>}
              {book && <a className="button secondary" href={book} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> WhatsApp</a>}
            </div>
          </div>
          {content.hours.length > 0 && (
            <div>
              <h3 style={{ marginTop: 0 }}>Opening hours</h3>
              <ul className="tt-hours">
                {content.hours.map((h) => <li key={h.days} className={today === h ? 'is-today' : undefined}><span>{h.days}</span><span>{h.open} – {h.close}</span></li>)}
              </ul>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
