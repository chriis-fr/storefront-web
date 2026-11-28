import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMenu } from '@/lib/menu/source';
import { currentSpecials, getSiteContent } from '@/lib/content';
import { CategoriesButton, MenuRow, SpecialCard, SwipeNav, TabStrip } from '@/components/tt/menu-parts';
import { CategoryIcon } from '@/components/tt/category-tiles';
import { lookFor } from '@/lib/menu/look';
import { BRAND } from '@/lib/brand';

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
  return name ? { title: `${name} · Menu`, description: `${name} at ${BRAND.longName}.`, alternates: { canonical: `/menu/${tab}` } } : {};
}

export default async function MenuTabPage({ params }: { params: Promise<{ tab: string }> }) {
  const { tab: id } = await params;
  const [menu, content] = await Promise.all([getMenu(), getSiteContent()]);
  const specials = currentSpecials(content.specials);
  const hasSpecials = specials.length > 0;

  // Order used by the chips, swipes and prev/next cards.
  const order = [...(hasSpecials ? ['specials'] : []), ...menu.groups.flatMap((g) => g.tabs)];
  const nameOf = (t: string) => (t === 'specials' ? 'Specials' : menu.tabs.find((x) => x.id === t)?.name ?? t);
  const at = order.indexOf(id);
  const prev = at > 0 ? order[at - 1] : undefined;
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : undefined;

  const tab = id === 'specials' ? null : menu.tabs.find((t) => t.id === id);
  if (id !== 'specials' && !tab) notFound();

  return (
    <>
      <TabStrip tabs={menu.tabs} groups={menu.groups} specials={hasSpecials} active={id} />
      <div className="tt-menu__wrap">
        {tab ? (
          <>
            <header className="tt-cat-head" style={{ ['--tint' as string]: lookFor(tab).tint }}>
              <CategoryIcon tab={tab} size={30} />
              <div>
                <h1>{tab.name}</h1>
                <p>{tab.blurb ?? lookFor(tab).line}</p>
              </div>
            </header>
            <ul className="tt-dishes">{tab.items.map((item) => <MenuRow key={item.id} item={item} />)}</ul>
          </>
        ) : (
          <>
            <h1 className="tt-brush">Specials</h1>
            {specials.length ? (
              <div className="tt-special-list">{specials.map((s) => <SpecialCard key={s.id} s={s} />)}</div>
            ) : (
              <p className="muted">No specials running right now. <Link className="tt-link" href="/menu">Back to the menu</Link></p>
            )}
          </>
        )}

        <nav className="tt-prevnext" aria-label="Other categories">
          {prev ? <Link href={`/menu/${prev}`} className="tt-pn is-prev"><ChevronLeft size={18} /><span><small>Previous</small>{nameOf(prev)}</span></Link> : <span />}
          {next ? <Link href={`/menu/${next}`} className="tt-pn is-next"><span><small>Next</small>{nameOf(next)}</span><ChevronRight size={18} /></Link> : <Link href="/menu" className="tt-pn is-next"><span><small>Back to</small>All categories</span><ChevronRight size={18} /></Link>}
        </nav>
        <p className="tt-swipe-hint">Swipe left or right for the next category</p>
      </div>
      <CategoriesButton tabs={menu.tabs} groups={menu.groups} specials={hasSpecials} />
      <SwipeNav prev={prev ? `/menu/${prev}` : undefined} next={next ? `/menu/${next}` : undefined} />
    </>
  );
}
