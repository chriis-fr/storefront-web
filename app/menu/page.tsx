import type { Metadata } from 'next';
import Link from 'next/link';
import { getMenu } from '@/lib/menu/source';
import { currentSpecials, getSiteContent } from '@/lib/content';
import { SpecialCard } from '@/components/tt/menu-parts';
import { CategoryGrid } from '@/components/tt/category-tiles';
import { BRAND } from '@/lib/brand';

// Rebuilt at most once a minute from the till, then served as a static page.
export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Menu',
  description: `Food, fresh juices and bar menu at ${BRAND.longName}, with today's specials. Prices straight from our till.`,
  alternates: { canonical: '/menu' },
};

// The QR code lands here: today's specials, then every category as a big tile.
export default async function MenuHome() {
  const [menu, content] = await Promise.all([getMenu(), getSiteContent()]);
  const specials = currentSpecials(content.specials);
  const today = specials.filter((s) => s.today);
  const byId = new Map(menu.tabs.map((t) => [t.id, t]));

  return (
    <div className="tt-menu__wrap">
      <p className="tt-menu__hello">Tap a category to see what&rsquo;s cooking.</p>
      {today.length > 0 && (
        <section className="tt-menu__section">
          <div className="tt-row-head">
            <h2 className="tt-brush">Today&rsquo;s specials</h2>
            {specials.length > today.length && <Link className="tt-link" href="/menu/specials">All →</Link>}
          </div>
          <div className="tt-special-strip">{today.slice(0, 6).map((s) => <SpecialCard key={s.id} s={s} compact />)}</div>
        </section>
      )}
      {menu.groups.map((g) => (
        <section key={g.id} className="tt-menu__section">
          <h2 className="tt-brush">{g.label}</h2>
          <CategoryGrid tabs={g.tabs.map((id) => byId.get(id)!).filter(Boolean)} />
        </section>
      ))}
      {!menu.live && <p className="tt-menu__note">Showing the printed menu prices. Live till prices appear once the menu is connected to Chains.</p>}
    </div>
  );
}
