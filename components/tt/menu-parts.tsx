/* eslint-disable @next/next/no-img-element */
// Server-only pieces of the QR menu. No client JavaScript: the menu must open
// instantly on a phone that has just scanned the table QR code.
import Link from 'next/link';
import { LayoutGrid, X } from 'lucide-react';
import type { MenuItem, MenuPrice, MenuTab } from '@/lib/menu/build';
import { CategoryGrid, CategoryIcon } from './category-tiles';
import { dayLabel, type Special } from '@/lib/content';

export const ksh = (n: number) => `Ksh ${n.toLocaleString('en-KE')}`;

function Price({ p }: { p: MenuPrice }) {
  return (
    <span className={`tt-price${p.soldOut ? ' is-out' : ''}`}>
      {p.label && <span className="tt-price__label">{p.label}</span>}
      <span className="tt-price__pill">{p.soldOut ? 'Sold out' : p.price != null ? ksh(p.price) : 'Ask us'}</span>
    </span>
  );
}

const WEIGHT = /^(.*?)\s*(1\/2\s*KG|½\s*kg|1\s*KG)$/i;
const weightLabel = (w: string) => (/1\/2|½/.test(w) ? '½ kg' : '1 kg');

/** "Choma 1/2KG", "Choma 1KG", "Dry Fry 1/2KG"… → a style × weight table, or null. */
function weightGrid(prices: MenuPrice[]) {
  if (prices.length < 2 || !prices.every((p) => p.label && WEIGHT.test(p.label))) return null;
  const styles: string[] = [];
  const weights: string[] = [];
  const cell = new Map<string, MenuPrice>();
  for (const p of prices) {
    const [, style, w] = p.label!.match(WEIGHT)!;
    const wl = weightLabel(w);
    if (!styles.includes(style)) styles.push(style);
    if (!weights.includes(wl)) weights.push(wl);
    cell.set(`${style}|${wl}`, p);
  }
  return { styles, weights, cell };
}

function PriceGrid({ grid }: { grid: NonNullable<ReturnType<typeof weightGrid>> }) {
  return (
    <table className="tt-grid">
      <thead><tr><th />{grid.weights.map((w) => <th key={w}>{w}</th>)}</tr></thead>
      <tbody>
        {grid.styles.map((s) => (
          <tr key={s}>
            <th scope="row">{s}</th>
            {grid.weights.map((w) => {
              const p = grid.cell.get(`${s}|${w}`);
              return <td key={w}>{p ? <span className={`tt-price__pill${p.soldOut ? ' is-out' : ''}`}>{p.soldOut ? 'Sold out' : p.price != null ? ksh(p.price) : 'Ask us'}</span> : '—'}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function MenuRow({ item }: { item: MenuItem }) {
  const single = item.prices.length === 1;
  const grid = weightGrid(item.prices);
  return (
    <li className="tt-dish" id={item.id}>
      {item.image && <img className="tt-dish__img" src={item.image} alt="" loading="lazy" width={72} height={72} />}
      <div className="tt-dish__body">
        <h3 className="tt-dish__name">
          {item.name}
          {item.vegetarian && <span className="tt-tag" title="Vegetarian">V</span>}
        </h3>
        {item.description && <p className="tt-dish__desc">{item.description}</p>}
        {grid ? <PriceGrid grid={grid} /> : (
          <div className={`tt-dish__prices${single ? '' : ' is-many'}`}>
            {item.prices.map((p, i) => <Price key={i} p={p} />)}
            {item.orderId && <Link className="tt-dish__order" href={`/products/${item.orderId}`} prefetch={false}>Order online →</Link>}
          </div>
        )}
      </div>
    </li>
  );
}

export function SpecialCard({ s, compact = false }: { s: Special & { today?: boolean }; compact?: boolean }) {
  return (
    <article className={`tt-special${compact ? ' is-compact' : ''}`}>
      {s.image && <img className="tt-special__img" src={s.image} alt="" loading="lazy" />}
      <div className="tt-special__body">
        <span className="tt-special__when">{s.today === false ? dayLabel(s.days) : s.days?.length ? `Today · ${dayLabel(s.days)}` : 'Today'}</span>
        <h3>{s.title}</h3>
        {s.body && <p>{s.body}</p>}
        {s.price != null && <span className="tt-price__pill">{ksh(s.price)}</span>}
      </div>
    </article>
  );
}

type Groups = Array<{ id: string; label: string; tabs: string[] }>;

/** Sticky, swipeable category chips; the open one is lit and scrolled into view. */
export function TabStrip({ tabs, active, groups, specials }: { tabs: MenuTab[]; active?: string; groups: Groups; specials: boolean }) {
  const byId = new Map(tabs.map((t) => [t.id, t]));
  return (
    <nav className="tt-tabs" aria-label="Menu categories">
      <div className="tt-tabs__track">
        {specials && (
          <Link href="/menu/specials" className={`tt-tab is-special${active === 'specials' ? ' is-active' : ''}`} aria-current={active === 'specials' ? 'page' : undefined}>
            <CategoryIcon tab={{ id: 'specials', items: [] }} size={15} /> Specials
          </Link>
        )}
        {groups.map((g) => (
          <span key={g.id} className="tt-tabs__group">
            <span className="tt-tabs__group-label">{g.label}</span>
            {g.tabs.map((id) => {
              const t = byId.get(id);
              if (!t) return null;
              return (
                <Link key={id} href={`/menu/${id}`} className={`tt-tab${active === id ? ' is-active' : ''}`} aria-current={active === id ? 'page' : undefined}>
                  <CategoryIcon tab={t} size={15} /> {t.name}
                </Link>
              );
            })}
          </span>
        ))}
      </div>
      <script dangerouslySetInnerHTML={{ __html: "(function(){var a=document.querySelector('.tt-tab.is-active'),t=document.querySelector('.tt-tabs__track');if(a&&t){var r=a.getBoundingClientRect(),q=t.getBoundingClientRect();t.scrollLeft+=r.left-q.left-(q.width-r.width)/2}})()" }} />
    </nav>
  );
}

/**
 * Thumb-reach "Categories" button, bottom right, opening a sheet with every category
 * tile. Uses the browser's popover (no React code); on a browser without it the
 * button simply goes to the category page.
 */
export function CategoriesButton({ tabs, groups, specials }: { tabs: MenuTab[]; groups: Groups; specials: boolean }) {
  const byId = new Map(tabs.map((t) => [t.id, t]));
  return (
    <>
      <button type="button" className="tt-fab" popoverTarget="tt-cats" id="tt-fab">
        <LayoutGrid size={18} aria-hidden /> Categories
      </button>
      <div popover="auto" id="tt-cats" className="tt-sheet" aria-label="All menu categories">
        <div className="tt-sheet__head">
          <strong>Menu</strong>
          <button type="button" popoverTarget="tt-cats" popoverTargetAction="hide" className="tt-icon-btn" aria-label="Close"><X size={18} /></button>
        </div>
        {specials && <CategoryGrid tabs={[]} specials />}
        {groups.map((g) => (
          <section key={g.id}>
            <h3 className="tt-sheet__group">{g.label}</h3>
            <CategoryGrid tabs={g.tabs.map((id) => byId.get(id)!).filter(Boolean)} />
          </section>
        ))}
      </div>
      <script dangerouslySetInnerHTML={{ __html: "if(!HTMLElement.prototype.togglePopover){document.getElementById('tt-fab').onclick=function(){location.href='/menu'}}" }} />
    </>
  );
}

/** Swipe left / right anywhere on the page (except the chip bar) for the next / previous category. */
export function SwipeNav({ prev, next }: { prev?: string; next?: string }) {
  const code = `(function(){var p=${JSON.stringify(prev ?? '')},n=${JSON.stringify(next ?? '')},x=0,y=0,ok=false;
document.addEventListener('touchstart',function(e){var t=e.target;ok=!(t.closest&&t.closest('.tt-tabs,.tt-sheet,.tt-grid'));x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
document.addEventListener('touchend',function(e){if(!ok)return;var dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
if(Math.abs(dx)>80&&Math.abs(dx)>2*Math.abs(dy)){var u=dx<0?n:p;if(u)location.href=u}},{passive:true})})()`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
