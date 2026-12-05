import type { Metadata } from 'next';
import Link from 'next/link';
import { getMenu } from '@/lib/menu/source';
import { currentSpecials, getSiteContent } from '@/lib/content';
import { SpecialCard } from '@/components/tt/menu-parts';
import { CategoryGrid } from '@/components/tt/category-tiles';
import { BRAND } from '@/lib/brand';
import { jsonLd, menuJsonLd, SEO_KEYWORDS } from '@/lib/seo';

// Rebuilt at most once a minute from the till, then served as a static page.
export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: `Menu & Prices | ${BRAND.longName}` },
  description: `The full ${BRAND.longName} menu with prices: nyama choma, mains, burgers, fresh juices, cocktails, whisky, wine and beer. Prices straight from our till.`,
  keywords: [...SEO_KEYWORDS, 'Triple Two Loresho menu prices', 'Triple Two drinks menu'],
  alternates: { canonical: '/menu' },
};

const GROUP_TITLE: Record<string, { eyebrow: string; title: string }> = {
  food: { eyebrow: 'From the kitchen', title: 'Food' },
  drinks: { eyebrow: 'Pressed & poured', title: 'Juices, shakes & hot drinks' },
  bar: { eyebrow: 'The bar', title: 'Cocktails, spirits, wine & beer' },
};

// The QR code lands here: a quiet welcome, today's specials, then every category as a photograph.
export default async function MenuHome() {
  const [menu, content] = await Promise.all([getMenu(), getSiteContent()]);
  const specials = currentSpecials(content.specials);
  const today = specials.filter((s) => s.today);
  const byId = new Map(menu.tabs.map((t) => [t.id, t]));

  return (
    <div className="lx-wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(menuJsonLd(menu.tabs))} />
      <header className="lx-welcome">
        <span className="lx-eyebrow">{BRAND.longName}</span>
        <h1>The Menu</h1>
        <p>Choose a section below. Prices are in Kenya shillings, as charged at our till.</p>
      </header>

      {today.length > 0 && (
        <section className="lx-section">
          <div className="lx-section__head">
            <span className="lx-eyebrow">Today</span>
            <h2>Specials</h2>
            {specials.length > today.length && <Link className="lx-textlink" href="/menu/specials">See all specials</Link>}
          </div>
          <div className="lx-special-strip">{today.slice(0, 6).map((s) => <SpecialCard key={s.id} s={s} compact />)}</div>
        </section>
      )}

      {menu.groups.map((g) => (
        <section key={g.id} className="lx-section">
          <div className="lx-section__head">
            <span className="lx-eyebrow">{GROUP_TITLE[g.id]?.eyebrow ?? g.label}</span>
            <h2>{GROUP_TITLE[g.id]?.title ?? g.label}</h2>
          </div>
          <CategoryGrid tabs={g.tabs.map((id) => byId.get(id)!).filter(Boolean)} />
        </section>
      ))}

      {!menu.live && <p className="lx-note">Showing the printed menu prices. The bar list and live till prices appear once the menu is connected to the Triple Two till.</p>}
    </div>
  );
}
