/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { Phone } from 'lucide-react';
import { BRAND, telHref } from '@/lib/brand';
import { StageScript } from '@/components/tt/menu-parts';

// The QR menu's own frame: logo, call, order online. No shop header, cart or
// client scripts, so it opens fast on a weak phone signal.
export default function MenuLayout({ children }: { children: React.ReactNode }) {
  const phone = BRAND.phones[0];
  return (
    <div className="tt-menu">
      <header className="tt-menu__top">
        <Link href="/menu" className="tt-menu__brand" aria-label="Menu home">
          <img src={BRAND.logo.whiteSmall} alt={BRAND.longName} width={48} height={40} />
          <span>Menu</span>
        </Link>
        <div className="tt-menu__actions">
          {phone && <a href={telHref(phone)} className="tt-icon-btn" aria-label={`Call ${phone}`}><Phone size={17} /></a>}
          <Link href="/" className="tt-menu__site" prefetch={false}>Our site</Link>
        </div>
      </header>
      <main>{children}</main>
      <footer className="tt-menu__foot">
        <p>Prices in Kenya shillings, as charged at the till. Ask your server about allergens.</p>
        <p><Link href="/" prefetch={false}>{BRAND.longName}</Link> · {BRAND.address} · <Link href="/menu/credits" prefetch={false}>Photo credits</Link></p>
      </footer>
      <StageScript />
    </div>
  );
}
