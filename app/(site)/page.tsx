/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { ArrowRight, Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ProductGrid } from '@/components/catalog/product-grid';
import { SpecialCard } from '@/components/tt/menu-parts';
import { CategoryGrid } from '@/components/tt/category-tiles';
import { SocialIcon } from '@/components/tt/social-icon';
import { getProducts } from '@/lib/provider';
import { getMenu } from '@/lib/menu/source';
import { currentSpecials, getSiteContent, nairobiToday, upcomingEvents, type OpeningHours } from '@/lib/content';
import { BRAND, instagram, telHref, whatsappLink } from '@/lib/brand';

export const revalidate = 60;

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
    getProducts({ limit: 8 }).catch(() => []),
  ]);
  const specials = currentSpecials(content.specials);
  const events = upcomingEvents(content.events).slice(0, 4);
  const today = hoursToday(content.hours);
  const book = whatsappLink(`Hi ${BRAND.name}, I'd like to book a table for `);
  const tabs = FEATURED_TABS.map((id) => menu.tabs.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => !!t).slice(0, 8);
  const dishCount = menu.tabs.reduce((n, t) => n + t.items.length, 0);

  return (
    <>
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
        <div className="tt-split__media"><img src="/tt/hero-bar-900.webp" alt="" loading="lazy" /></div>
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
            <p className="muted tt-empty">Events and special nights are announced here and on Instagram.</p>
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
          <div className="tt-gallery">
            {content.gallery.slice(0, 8).map((p, i) => <img key={p.src + i} src={p.src} alt={p.alt ?? ''} loading="lazy" />)}
          </div>
        </div>
      </section>

      {/* ── Visit ── */}
      <section className="tt-section tt-section--alt" id="visit">
        <div className="container tt-visit">
          <div>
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
