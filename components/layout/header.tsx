/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { ShoppingBag, UserRound } from 'lucide-react';
import { Slot } from '@/components/plugin-slot';
import { BRAND } from '@/lib/brand';
import { CartCount } from './cart-count';
import { MobileMenu } from './mobile-menu';

export const SITE_NAV = [
  { href: '/menu', label: 'Menu' },
  { href: '/#specials', label: 'Specials' },
  { href: '/#whats-on', label: "What's on" },
  { href: '/rooms', label: 'Rooms' },
  { href: '/search', label: 'Order online' },
  { href: '/#visit', label: 'Visit us' },
];

export function Header({ banner }: { banner?: string | null }) {
  return (
    <>
      {banner && <div className="tt-announce">{banner}</div>}
      <header className="tt-header">
        <Slot name="Header.before" />
        <div className="container tt-header__bar">
          <Link href="/" className="tt-header__logo" aria-label={`${BRAND.longName} home`}>
            <img src={BRAND.logo.whiteSmall} alt={BRAND.longName} width={64} height={48} />
          </Link>
          <nav className="tt-header__nav" aria-label="Main">
            {SITE_NAV.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
          </nav>
          <div className="tt-header__actions">
            <Link className="button ghost icon-only hide-sm" href="/account" aria-label="My account"><UserRound size={18} /></Link>
            <Link className="button" href="/cart" aria-label="Cart">
              <ShoppingBag size={17} /> <span className="hide-sm">Cart</span> <CartCount />
            </Link>
            <MobileMenu links={SITE_NAV} />
          </div>
        </div>
        <Slot name="Header.after" />
      </header>
    </>
  );
}
