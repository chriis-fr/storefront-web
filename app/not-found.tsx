/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false, follow: true } };

// Any address that doesn't exist lands here: the way back to the menu and the site,
// never a bare error page.
export default function NotFound() {
  return (
    <div className="lx-menu">
      <main className="lx-wrap" style={{ textAlign: 'center', paddingTop: 70, paddingBottom: 70 }}>
        <img src={BRAND.logo.white} alt={BRAND.longName} width={120} height={144} style={{ width: 96, height: 'auto', margin: '0 auto 22px', display: 'block' }} />
        <span className="lx-eyebrow">{BRAND.longName}</span>
        <h1 style={{ fontFamily: 'var(--lx-serif)', fontWeight: 500, fontSize: '2.4rem', margin: '10px 0 12px', textTransform: 'none' }}>This page has moved</h1>
        <p style={{ color: 'var(--lx-soft)', maxWidth: 340, margin: '0 auto 28px', lineHeight: 1.6 }}>
          The link you followed is out of date. Everything is still here:
        </p>
        <nav style={{ display: 'flex', gap: 22, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link className="lx-textlink" href="/menu">The menu</Link>
          <Link className="lx-textlink" href="/">Home</Link>
          <Link className="lx-textlink" href="/#visit">Visit us</Link>
          <Link className="lx-textlink" href="/search">Order online</Link>
        </nav>
      </main>
    </div>
  );
}
