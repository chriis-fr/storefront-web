/* eslint-disable @next/next/no-img-element */
// Server-only pieces of the QR menu, set like a luxury hotel's menu: serif names,
// prices aligned on the right after a dotted leader, photographs doing the selling.
// No client JavaScript beyond two tiny inline scripts (centre the open tab; swipe).
import Link from 'next/link';
import { X } from 'lucide-react';
import type { MenuItem, MenuPrice, MenuTab } from '@/lib/menu/build';
import { CategoryGrid } from './category-tiles';
import { dayLabel, type Special } from '@/lib/content';

/** Whole shillings with thousands separators; the currency is stated once per page. */
export const amount = (n: number) => n.toLocaleString('en-KE');
export const ksh = (n: number) => `KSh ${amount(n)}`;

function priceText(p: MenuPrice) {
  return p.soldOut ? 'Sold out' : p.price != null ? amount(p.price) : 'Ask us';
}

// ─── Weight grid (222 Flames: style × ½ kg / 1 kg) ───────────────────────────

const WEIGHT = /^(.*?)\s*(1\/2\s*KG|½\s*kg|1\s*KG)$/i;
const weightLabel = (w: string) => (/1\/2|½/.test(w) ? '½ kg' : '1 kg');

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

function WeightTable({ grid }: { grid: NonNullable<ReturnType<typeof weightGrid>> }) {
  return (
    <table className="lx-wtable">
      <thead><tr><th />{grid.weights.map((w) => <th key={w}>{w}</th>)}</tr></thead>
      <tbody>
        {grid.styles.map((s) => (
          <tr key={s}>
            <th scope="row">{s}</th>
            {grid.weights.map((w) => {
              const p = grid.cell.get(`${s}|${w}`);
              return <td key={w} className={p?.soldOut ? 'is-out' : undefined}>{p ? priceText(p) : '—'}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ─── A dish or drink ─────────────────────────────────────────────────────────

export function MenuRow({ item }: { item: MenuItem }) {
  const grid = weightGrid(item.prices);
  const single = item.prices.length === 1 && !item.prices[0].label ? item.prices[0] : null;
  return (
    <li className="lx-item" id={item.id}>
      {item.image && <ItemPhoto item={item} />}
      <div className="lx-item__body">
        <div className="lx-item__line">
          <h3 className="lx-item__name">
            {item.name}
            {item.vegetarian && <span className="lx-veg" title="Vegetarian">V</span>}
          </h3>
          {single && (
            <>
              <span className="lx-leader" aria-hidden />
              <span className={`lx-price${single.soldOut ? ' is-out' : ''}`}>{priceText(single)}</span>
            </>
          )}
        </div>
        {item.description && <p className="lx-item__desc">{item.description}</p>}
        {grid ? <WeightTable grid={grid} /> : !single && (
          <ul className="lx-sizes">
            {item.prices.map((p, i) => (
              <li key={i} className={p.soldOut ? 'is-out' : undefined}>
                <span>{p.label ?? 'Price'}</span>
                <span className="lx-leader" aria-hidden />
                <span className="lx-price">{priceText(p)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

/** A small photo; tap for the large one (which only loads when opened). */
function ItemPhoto({ item }: { item: MenuItem }) {
  const pid = `ph-${item.id}`;
  const first = item.prices.find((p) => p.price != null && !p.soldOut);
  return (
    <>
      <button type="button" className={`lx-item__photo${item.imageGeneric ? ' is-generic' : ''}${item.imageOwn ? ' is-own' : ''}`} popoverTarget={pid} aria-label={`Photo of ${item.name}`}>
        <img src={item.image!} alt="" loading="lazy" decoding="async" width={72} height={72} />
      </button>
      <div popover="auto" id={pid} className={`lx-photo${item.imageOwn ? ' is-own' : ''}`}>
        <button type="button" popoverTarget={pid} popoverTargetAction="hide" className="lx-photo__close" aria-label="Close"><X size={18} /></button>
        <img src={item.imageLarge ?? item.image!} alt={item.name} loading="lazy" decoding="async" />
        <div className="lx-photo__info">
          <h3>{item.name}</h3>
          {first && <p className="lx-photo__price">{first.label ? `${first.label} · ` : ''}KSh {amount(first.price!)}</p>}
          {item.description && <p>{item.description}</p>}
          {item.imageGeneric && <p className="lx-photo__note">Photograph shows the category, not this exact item.</p>}
        </div>
      </div>
    </>
  );
}

// ─── Bar list: one row per drink, a column per size ──────────────────────────

/** Spirits poured by the tot and sold by the bottle read best as a table. */
export function sizeColumns(items: MenuItem[]): string[] | null {
  const multi = items.filter((i) => i.prices.length > 1 || i.prices[0]?.label);
  if (multi.length < Math.max(3, items.length * 0.4)) return null;
  const order = new Map<string, number>();
  for (const i of items) for (const p of i.prices) if (p.label && !order.has(p.label)) order.set(p.label, sizeOrder(p.label));
  const cols = [...order.entries()].sort((a, b) => a[1] - b[1]).map(([l]) => l);
  return cols.length >= 2 && cols.length <= 4 ? cols : null;
}

function sizeOrder(label: string) {
  if (/tot|shot/i.test(label)) return 0;
  const m = label.match(/([\d.]+)\s*(ml|l)/i);
  return m ? Number(m[1]) * (m[2].toLowerCase() === 'l' ? 1000 : 1) : 99999;
}

export function BarTable({ items, cols }: { items: MenuItem[]; cols: string[] }) {
  const sections = groupBySection(items);
  return (
    <div className="lx-bar">
      {sections.map(([section, rows]) => (
        <section key={section ?? 'all'}>
          {section && <h2 className="lx-subhead">{section}</h2>}
          <table className="lx-bartable">
            <thead><tr><th scope="col"><span className="sr-only">Drink</span></th>{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id} id={item.id}>
                  <th scope="row">
                    <span className="lx-bartable__name">
                      {item.image && !item.imageGeneric && <img src={item.image} alt="" loading="lazy" decoding="async" width={36} height={36} />}
                      {item.name}
                    </span>
                  </th>
                  {cols.map((c) => {
                    const p = item.prices.find((x) => x.label === c) ?? (item.prices.length === 1 && !item.prices[0].label && c === cols[cols.length - 1] ? item.prices[0] : undefined);
                    return <td key={c} className={p?.soldOut ? 'is-out' : undefined}>{p ? priceText(p) : '—'}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

export function groupBySection(items: MenuItem[]): Array<[string | undefined, MenuItem[]]> {
  const out: Array<[string | undefined, MenuItem[]]> = [];
  for (const i of items) {
    const last = out[out.length - 1];
    if (last && last[0] === i.section) last[1].push(i);
    else out.push([i.section, [i]]);
  }
  return out;
}

// ─── Specials ────────────────────────────────────────────────────────────────

export function SpecialCard({ s, compact = false }: { s: Special & { today?: boolean }; compact?: boolean }) {
  return (
    <article className={`lx-special${compact ? ' is-compact' : ''}`}>
      {s.image && <img className="lx-special__img" src={s.image} alt="" loading="lazy" />}
      <div className="lx-special__body">
        <span className="lx-eyebrow">{s.today === false ? dayLabel(s.days) : s.days?.length ? `Today · ${dayLabel(s.days)}` : 'Today'}</span>
        <h3>{s.title}</h3>
        {s.body && <p>{s.body}</p>}
        {s.price != null && <span className="lx-special__price">KSh {amount(s.price)}</span>}
      </div>
    </article>
  );
}

// ─── Navigation ──────────────────────────────────────────────────────────────

type Groups = Array<{ id: string; label: string; tabs: string[] }>;

/** Quiet text tabs under the top bar; the open one is underlined and centred. */
export function TabStrip({ tabs, active, groups, specials }: { tabs: MenuTab[]; active?: string; groups: Groups; specials: boolean }) {
  const byId = new Map(tabs.map((t) => [t.id, t]));
  const ids = [...(specials ? ['specials'] : []), ...groups.flatMap((g) => g.tabs)];
  return (
    <nav className="lx-tabs" aria-label="Menu categories">
      <div className="lx-tabs__track">
        {ids.map((id) => {
          const name = id === 'specials' ? 'Specials' : byId.get(id)?.name;
          if (!name) return null;
          return (
            <Link key={id} href={`/menu/${id}`} className={`lx-tab${active === id ? ' is-active' : ''}`} aria-current={active === id ? 'page' : undefined}>
              {name}
            </Link>
          );
        })}
      </div>
      <script dangerouslySetInnerHTML={{ __html: "(function(){var a=document.querySelector('.lx-tab.is-active'),t=document.querySelector('.lx-tabs__track');if(a&&t){var r=a.getBoundingClientRect(),q=t.getBoundingClientRect();t.scrollLeft+=r.left-q.left-(q.width-r.width)/2}})()" }} />
    </nav>
  );
}

/** "All categories": a small floating button that opens every category card from the bottom. */
export function CategoriesButton({ tabs, groups, specials }: { tabs: MenuTab[]; groups: Groups; specials: boolean }) {
  const byId = new Map(tabs.map((t) => [t.id, t]));
  return (
    <>
      <button type="button" className="lx-fab" popoverTarget="lx-cats" id="lx-fab">All categories</button>
      <div popover="auto" id="lx-cats" className="lx-sheet" aria-label="All menu categories">
        <div className="lx-sheet__head">
          <span className="lx-eyebrow">The menu</span>
          <button type="button" popoverTarget="lx-cats" popoverTargetAction="hide" className="lx-icon-btn" aria-label="Close"><X size={18} /></button>
        </div>
        {specials && <CategoryGrid tabs={[]} specials />}
        {groups.map((g) => (
          <section key={g.id}>
            <h3 className="lx-sheet__group">{g.label}</h3>
            <CategoryGrid tabs={g.tabs.map((id) => byId.get(id)!).filter(Boolean)} />
          </section>
        ))}
      </div>
      <script dangerouslySetInnerHTML={{ __html: "if(!HTMLElement.prototype.togglePopover){document.getElementById('lx-fab').onclick=function(){location.href='/menu'}}" }} />
    </>
  );
}

/** Swipe left / right anywhere (except the tabs and tables) for the next / previous category. */
export function SwipeNav({ prev, next }: { prev?: string; next?: string }) {
  const code = `(function(){var p=${JSON.stringify(prev ?? '')},n=${JSON.stringify(next ?? '')},x=0,y=0,ok=false;
document.addEventListener('touchstart',function(e){var t=e.target;ok=!(t.closest&&t.closest('.lx-tabs,.lx-sheet,.lx-photo,table'));x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
document.addEventListener('touchend',function(e){if(!ok)return;var dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
if(Math.abs(dx)>80&&Math.abs(dx)>2*Math.abs(dy)){var u=dx<0?n:p;if(u)location.href=u}},{passive:true})})()`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
