/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { Slot } from '@/components/plugin-slot';
import { BRAND, telHref, whatsappLink } from '@/lib/brand';
import type { OpeningHours } from '@/lib/content';
import { SocialIcon } from '@/components/tt/social-icon';

export function Footer({ hours }: { hours: OpeningHours[] }) {
  const wa = whatsappLink(`Hi ${BRAND.name}!`);
  return (
    <footer className="tt-footer">
      <div className="container tt-footer__grid">
        <div className="stack" style={{ gap: 12 }}>
          <img src={BRAND.logo.white} alt={BRAND.longName} width={120} height={120} style={{ width: 110, height: 'auto' }} />
          <p className="muted" style={{ margin: 0, maxWidth: 340 }}>{BRAND.intro}</p>
          {BRAND.socials.length > 0 && (
            <div className="tt-socials">
              {BRAND.socials.map((s) => (
                <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${s.label} @${s.handle}`}><SocialIcon id={s.id} /></a>
              ))}
            </div>
          )}
        </div>

        <div>
          <h4>Visit</h4>
          <p className="muted" style={{ margin: '0 0 8px' }}>{BRAND.address}</p>
          <a className="tt-link" href={BRAND.mapsUrl} target="_blank" rel="noopener noreferrer">Get directions →</a>
        </div>

        {hours.length > 0 && (
          <div>
            <h4>Opening hours</h4>
            <ul className="tt-hours">
              {hours.map((h) => <li key={h.days}><span>{h.days}</span><span>{h.open} – {h.close}</span></li>)}
            </ul>
          </div>
        )}

        <div>
          <h4>Contact</h4>
          <ul className="tt-plain-list">
            {BRAND.phones.map((p) => <li key={p}><a href={telHref(p)}>{p}</a></li>)}
            {wa && <li><a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp us</a></li>}
            {BRAND.email && <li><a href={`mailto:${BRAND.email}`}>{BRAND.email}</a></li>}
            <li><Link href="/menu">Menu</Link> · <Link href="/search">Order online</Link></li>
          </ul>
        </div>
        <Slot name="Footer.columns" />
      </div>

      <div className="tt-footer__base">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <span>© 2026 {BRAND.longName} · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></span>
          <a href="https://chains-erp.com" target="_blank" rel="noopener noreferrer">Powered by Chains ERP</a>
        </div>
      </div>
    </footer>
  );
}
