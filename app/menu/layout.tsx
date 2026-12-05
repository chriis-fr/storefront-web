/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { Phone } from 'lucide-react';
import { BRAND, telHref } from '@/lib/brand';
import { PoweredByChains } from '@/components/tt/powered-by-chains';

// The QR menu's own frame: the 222 mark, call, and a way back to the site. No shop
// header, cart or client scripts, so it opens fast on a weak phone signal.
export default function MenuLayout({ children }: { children: React.ReactNode }) {
  const phone = BRAND.phones[0];
  return (
    <div className="lx-menu">
      <header className="lx-top">
        <Link href="/menu" className="lx-top__brand" aria-label="The menu">
          <img src={BRAND.logo.whiteSmall} alt={BRAND.longName} width={40} height={48} />
        </Link>
        <Link href="/menu" className="lx-top__title">Menu</Link>
        <div className="lx-top__actions">
          {phone && <a href={telHref(phone)} className="lx-icon-btn" aria-label={`Call ${phone}`}><Phone size={16} /></a>}
          <Link href="/" className="lx-textlink" prefetch={false}>Our site</Link>
        </div>
      </header>
      <main>{children}</main>
      <footer className="lx-foot">
        <img src={BRAND.logo.whiteSmall} alt="" width={32} height={38} />
        <p>Prices in Kenya shillings, as charged at the till. Please tell your server about any allergies.</p>
        <p><Link href="/" prefetch={false}>{BRAND.longName}</Link> · {BRAND.address} · <Link href="/menu/credits" prefetch={false}>Photo credits</Link></p>
        <PoweredByChains />
      </footer>
    </div>
  );
}
