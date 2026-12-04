// Builds the QR menu from the printed menu (which dishes, in what order, described how)
// and the till price list (what they cost). Pure: no fetching, so it is tested directly.

import printed from './printed.json';
import links from './links.json';
import photos from './photos.json';
import { GROUP_LABEL, HIDE_FROM_MENU, MADE_TO_ORDER_TABS, MISFILED, POS_TABS, drinkTabByName, sectionFor, sectionRank, PRINTED_TABS, UNMATCHED_PRICE, type MenuGroup } from './config';
import { bestMatch, displayName, splitSize, type BoardItem } from './match';

export type MenuPrice = {
  label?: string;
  /** null → no till price found: show "Ask us", never a guess. */
  price: number | null;
  posId?: string;
  soldOut?: boolean;
};

export type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  vegetarian?: boolean;
  prices: MenuPrice[];
  /** Square photo, small (about 96 px on screen) and large (tap to enlarge). */
  image?: string | null;
  imageLarge?: string | null;
  /** The photo stands for the category, not this exact item. */
  imageGeneric?: boolean;
  /** Triple Two's own photo, exactly as printed: shown whole, never cropped. */
  imageOwn?: boolean;
  /** Till id when the same item can be ordered on the online shop. */
  orderId?: string;
  /** Sub-heading inside a bar tab (Scotch / Irish, Red / White…), set by sectionFor. */
  section?: string;
};

export type MenuTab = { id: string; name: string; group: MenuGroup; blurb?: string; items: MenuItem[] };

export type MenuReportRow = { tab: string; item: string; variant?: string; status: 'linked' | 'matched' | 'tie' | 'missing'; pos?: string; printed: number | null; till?: number };

export type Menu = {
  tabs: MenuTab[];
  groups: Array<{ id: MenuGroup; label: string; tabs: string[] }>;
  /** false → no till connected (demo): printed prices are shown. */
  live: boolean;
  report: MenuReportRow[];
};

type PrintedItem = { id: string; name: string; description: string | null; vegetarian?: boolean; printedPrice: number | null; variants: Array<{ label: string; printedPrice: number | null }> };
type PrintedTab = { id: string; name: string; group: MenuGroup; blurb?: string; items: PrintedItem[] };

/** links.json: "<item id>" or "<item id>#<variant label>" → till item id or exact till name; null = no till item. */
const LINKS = links as Record<string, string | null>;

function linked(key: string, board: BoardItem[]): BoardItem | null | undefined {
  if (!(key in LINKS)) return undefined;
  const target = LINKS[key];
  if (target == null) return null;
  const t = target.toLowerCase();
  return board.find((b) => b.id === target) ?? board.find((b) => b.name.trim().toLowerCase() === t) ?? null;
}

export function buildMenu(board: BoardItem[] | null): Menu {
  const live = !!board && board.length > 0;
  const till = (board ?? []).filter((b) => !HIDE_FROM_MENU.some((re) => re.test(b.name)));
  const report: MenuReportRow[] = [];
  const used = new Set<string>();

  const priceFor = (tab: PrintedTab, item: PrintedItem, label: string | undefined, printedPrice: number | null): MenuPrice => {
    if (!live) return { label, price: printedPrice };
    const key = label ? `${item.id}#${label}` : item.id;
    const query = label ? `${item.name} ${label}` : item.name;
    let pos = linked(key, till);
    let status: MenuReportRow['status'] = 'linked';
    if (pos === undefined) {
      const m = bestMatch(query, till, PRINTED_TABS[tab.id]?.prefer);
      pos = m.item;
      status = !m.item ? 'missing' : m.ties.length ? 'tie' : 'matched';
    } else if (pos === null) status = 'missing';
    report.push({ tab: tab.id, item: item.name, variant: label, status, pos: pos?.name, printed: printedPrice, till: pos?.price });
    if (!pos) return { label, price: UNMATCHED_PRICE === 'printed' ? printedPrice : null };
    used.add(pos.id);
    return { label, price: pos.price, posId: pos.id, soldOut: pos.stock === 0 };
  };

  const tabs: MenuTab[] = [];
  for (const tab of (printed as { tabs: PrintedTab[] }).tabs) {
    const items: MenuItem[] = tab.items.map((item) => {
      const prices = item.variants.length
        ? item.variants.map((v) => priceFor(tab, item, v.label, v.printedPrice))
        : [priceFor(tab, item, undefined, item.printedPrice)];
      const first = prices.length === 1 ? till.find((b) => b.id === prices[0].posId) : undefined;
      return {
        id: item.id,
        name: item.name,
        description: item.description,
        vegetarian: item.vegetarian,
        prices,
        ...photoFor(tab.id, first?.imageUrl, (photos.items as Photos)[item.id]),
        orderId: first?.online ? first.id : undefined,
      };
    });
    tabs.push({ id: tab.id, name: tab.name, group: tab.group, blurb: tab.blurb, items });
  }

  // Till items in a printed tab's own categories that the printed menu doesn't list.
  if (live) {
    for (const tab of tabs) {
      const from = PRINTED_TABS[tab.id]?.extraFrom;
      if (!from) continue;
      const extra = tillTab(till.filter((b) => !used.has(b.id) && (inCats(b, from) || byName(b, tab.id))), `${tab.id}-`, tab.id);
      tab.items.push(...extra);
      extra.forEach((e) => e.prices.forEach((p) => p.posId && used.add(p.posId)));
    }
    for (const t of POS_TABS) {
      const items = tillTab(till.filter((b) => !used.has(b.id) && (inCats(b, t.from) || byName(b, t.id)) && !isMisfiled(b)), '', t.id);
      if (items.length) tabs.push({ id: t.id, name: t.name, group: t.group, blurb: t.blurb, items });
    }
  }

  const groups = (['food', 'drinks', 'bar'] as MenuGroup[])
    .map((g) => ({ id: g, label: GROUP_LABEL[g], tabs: tabs.filter((t) => t.group === g && t.items.length).map((t) => t.id) }))
    .filter((g) => g.tabs.length);

  return { tabs: tabs.filter((t) => t.items.length), groups, live, report };
}

/** Every till category some tab is built from: an item in one of these is placed by its category. */
const DETAILED_CATS = new Set([
  ...POS_TABS.flatMap((t) => t.from),
  ...Object.values(PRINTED_TABS).flatMap((t) => t.extraFrom ?? []),
].map((c) => c.toUpperCase()));

/** A till without detailed categories (only "Drinks", "Food", or none): place the item by its name. */
function byName(b: BoardItem, tabId: string) {
  if (DETAILED_CATS.has((b.categoryName ?? '').trim().toUpperCase())) return false;
  return drinkTabByName(b.name) === tabId;
}

function inCats(b: BoardItem, cats: string[]) {
  const c = (b.categoryName ?? '').trim().toUpperCase();
  return cats.some((x) => x.toUpperCase() === c);
}

/** One row per drink: "CAPTAIN GOLD TOTS" + "CAPTAIN GOLD 750ML" → Captain Gold · Tot 300 · 750 ml 3000. */
function tillTab(items: BoardItem[], idPrefix: string, tabId: string): MenuItem[] {
  const rows = new Map<string, { name: string; description: string | null; image: string | null; prices: Array<MenuPrice & { order: number }>; online?: string }>();
  for (const b of items) {
    if (!(b.price > 0)) continue; // open-price buttons ("JUICE BAR 0") are not menu items
    const { base, size } = splitSize(b.name);
    const key = base.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const row = rows.get(key) ?? { name: displayName(base), description: b.description ?? null, image: b.imageUrl ?? null, prices: [] };
    if (row.prices.some((p) => p.label === size.label)) continue; // same size typed twice: keep the first
    row.prices.push({ label: size.label, price: b.price, posId: b.id, soldOut: b.stock === 0 && !MADE_TO_ORDER_TABS.has(tabId), order: size.order });
    if (b.online && !row.online) row.online = b.id;
    rows.set(key, row);
  }
  return [...rows.entries()]
    .map(([key, r]) => {
      const prices = r.prices.sort((a, b) => a.order - b.order).map(({ order: _o, ...p }) => p);
      return {
        id: idPrefix + key.replace(/ /g, '-'),
        name: r.name,
        description: r.description,
        prices,
        ...photoFor(tabId, r.image, brandPhoto(r.name, tabId)),
        orderId: prices.length === 1 ? r.online : undefined,
      };
    })
    .filter((r) => r.prices.some((p) => !p.soldOut))
    .map((r) => ({ ...r, section: sectionFor(tabId, r.name) }))
    .sort((a, b) => sectionRank(tabId, a.section) - sectionRank(tabId, b.section) || a.name.localeCompare(b.name));
}

// ─── Photos ───────────────────────────────────────────────────────────────────

type Photo = { s: string; l: string; own?: boolean };
type Photos = Record<string, Photo>;
const BRANDS = (photos.brands as Array<{ key: string; match: string; cocktail: boolean }>).map((b) => ({ ...b, re: new RegExp(b.match, 'i') }));

/** The till's own photo first, then the item's photo, then the category's. */
function photoFor(tabId: string, tillImage: string | null | undefined, own: Photo | undefined): Pick<MenuItem, 'image' | 'imageLarge' | 'imageGeneric' | 'imageOwn'> {
  if (tillImage) return { image: tillImage, imageLarge: tillImage };
  if (own) return { image: own.s, imageLarge: own.l, imageOwn: own.own };
  const cat = (photos.cats as Photos)[tabId];
  return cat ? { image: cat.s, imageLarge: cat.l, imageGeneric: true, imageOwn: cat.own } : { image: null };
}

/** Bottle or cocktail photo for a bar row, by its till name (cocktail photos only in cocktail tabs). */
function brandPhoto(name: string, tabId: string): Photo | undefined {
  const cocktailTab = tabId === 'cocktails' || tabId === 'shooters';
  const order = cocktailTab ? [...BRANDS.filter((b) => b.cocktail), ...BRANDS.filter((b) => !b.cocktail)] : BRANDS.filter((b) => !b.cocktail);
  const hit = order.find((b) => b.re.test(name));
  return hit ? (photos.bar as Photos)[hit.key] : undefined;
}

function isMisfiled(b: BoardItem) {
  const n = b.name.trim().toLowerCase();
  return MISFILED.some((m) => n === m || n.startsWith(`${m} `));
}
