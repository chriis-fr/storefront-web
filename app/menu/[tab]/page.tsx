/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getMenu } from '@/lib/menu/source';
import { currentSpecials, getSiteContent } from '@/lib/content';
import { BarTable, CategoriesButton, MenuRow, SpecialCard, SwipeNav, TabStrip, groupBySection, sizeColumns } from '@/components/tt/menu-parts';
import { categoryPhoto } from '@/components/tt/category-tiles';
import { lookFor } from '@/lib/menu/look';
import { BRAND } from '@/lib/brand';
import { jsonLd, menuSectionJsonLd } from '@/lib/seo';

export const revalidate = 60;
// Tabs that appear later (a new till category) are built on first visit.
export const dynamicParams = true;

export async function generateStaticParams() {
  const menu = await getMenu();
  return [{ tab: 'specials' }, ...menu.tabs.map((t) => ({ tab: t.id }))];
}

export async function generateMetadata({ params }: { params: Promise<{ tab: string }> }): Promise<Metadata> {
  const { tab } = await params;
  const name = tab === 'specials' ? 'Specials' : (await getMenu()).tabs.find((t) => t.id === tab)?.name;
  return name
    ? {
        title: { absolute: `${name} — Menu & Prices | ${BRAND.longName}` },
        description: `${name} at ${BRAND.longName}, Loresho, Nairobi, with prices in KSh as charged at our till.`,
        alternates: { canonical: `/menu/${tab}` },
        openGraph: { title: `${name} at ${BRAND.longName}`, url: `/menu/${tab}`, siteName: BRAND.longName, locale: 'en_KE', type: 'website' },
      }
    : { title: 'Menu', robots: { index: false } };
}

export default async function MenuTabPage({ params }: { params: Promise<{ tab: string }> }) {
  const { tab: id } = await params;
  const [menu, content] = await Promise.all([getMenu(), getSiteContent()]);
  const specials = currentSpecials(content.specials);
  const hasSpecials = specials.length > 0;

  // Order used by the tabs, swipes and previous/next links.
  const order = [...(hasSpecials ? ['specials'] : []), ...menu.groups.flatMap((g) => g.tabs)];
  const nameOf = (t: string) => (t === 'specials' ? 'Specials' : menu.tabs.find((x) => x.id === t)?.name ?? t);
  const at = order.indexOf(id);
  const prev = at > 0 ? order[at - 1] : undefined;
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : undefined;

  const tab = id === 'specials' ? null : menu.tabs.find((t) => t.id === id);
  // A section that doesn't exist (an old link, a bar section while the till is offline):
  // back to the menu, never a dead page.
  if (id !== 'specials' && !tab) redirect('/menu');

  const photo = tab ? categoryPhoto(tab) : null;
  const cols = tab && tab.group !== 'food' ? sizeColumns(tab.items) : null;

  return (
    <>
      <TabStrip tabs={menu.tabs} groups={menu.groups} specials={hasSpecials} active={id} />
      {tab ? (
        <>
          <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(menuSectionJsonLd(tab))} />
          <header className={`lx-cover${photo ? '' : ' is-plain'}`}>
            {photo && <img src={photo} alt="" fetchPriority="high" decoding="async" />}
            <div className="lx-cover__text">
              <span className="lx-eyebrow">{tab.group === 'food' ? 'From the kitchen' : tab.group === 'bar' ? 'The bar' : 'Pressed & poured'}</span>
              <h1>{tab.name}</h1>
              <p>{tab.blurb ?? lookFor(tab).line}</p>
            </div>
          </header>
          <div className="lx-wrap">
            <div className="lx-pagebar">
              {tab.items.some((i) => i.orderId) ? <Link className="lx-textlink" href="/search" prefetch={false}>Order for delivery</Link> : <span />}
              <p className="lx-currency">Prices in KSh</p>
            </div>
            {cols ? (
              <BarTable items={tab.items} cols={cols} />
            ) : (
              groupBySection(tab.items).map(([section, items]) => (
                <section key={section ?? 'all'}>
                  {section && <h2 className="lx-subhead">{section}</h2>}
                  <ul className="lx-items">{items.map((item) => <MenuRow key={item.id} item={item} />)}</ul>
                </section>
              ))
            )}
            <PrevNext prev={prev} next={next} nameOf={nameOf} />
          </div>
        </>
      ) : (
        <div className="lx-wrap">
          <header className="lx-welcome">
            <span className="lx-eyebrow">Today</span>
            <h1>Specials</h1>
          </header>
          {specials.length ? (
            <div className="lx-special-list">{specials.map((s) => <SpecialCard key={s.id} s={s} />)}</div>
          ) : (
            <p className="lx-note">No specials running right now. <Link className="lx-textlink" href="/menu">Back to the menu</Link></p>
          )}
          <PrevNext prev={prev} next={next} nameOf={nameOf} />
        </div>
      )}
      <CategoriesButton tabs={menu.tabs} groups={menu.groups} specials={hasSpecials} />
      <SwipeNav prev={prev ? `/menu/${prev}` : undefined} next={next ? `/menu/${next}` : undefined} />
    </>
  );
}

function PrevNext({ prev, next, nameOf }: { prev?: string; next?: string; nameOf: (t: string) => string }) {
  return (
    <nav className="lx-prevnext" aria-label="Other sections">
      {prev ? <Link href={`/menu/${prev}`}><small>Previous</small>{nameOf(prev)}</Link> : <span />}
      {next ? <Link href={`/menu/${next}`} className="is-next"><small>Next</small>{nameOf(next)}</Link> : <Link href="/menu" className="is-next"><small>Back to</small>The menu</Link>}
    </nav>
  );
}
