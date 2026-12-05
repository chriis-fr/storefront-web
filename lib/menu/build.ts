// Builds the QR menu from the printed menu (which dishes, in what order, described how)
// and the till price list (what they cost). Pure: no fetching, so it is tested directly.

import printed from './printed.json';
import links from './links.json';
import photos from './photos.json';
import { GROUP_LABEL, HIDE_FROM_MENU, MADE_TO_ORDER_TABS, MISFILED, POS_TABS, drinkTabByName, sectionFor, sectionRank, PRINTED_TABS, UNMATCHED_PRICE, type MenuGroup } from './config';
import { bestMatch, type BoardItem } from './match';
import { canonicalDrink } from './drinks';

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

/** The till has the same drink and size twice; the menu shows one (see groupDrinks). */
export type DuplicateRow = { drink: string; size: string | null; kept: string; keptPrice: number; dropped: string; droppedPrice: number };

export type Menu = {
  tabs: MenuTab[];
  groups: Array<{ id: MenuGroup; label: string; tabs: string[] }>;
  /** false → no till connected (demo): printed prices are shown. */
  live: boolean;
  report: MenuReportRow[];
  /** Till rows hidden as duplicates of another row (for the POS clean-up). */
  duplicates: DuplicateRow[];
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
  const duplicates: DuplicateRow[] = [];
  const printedSeen = new Set<string>();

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
    }).filter((item) => {
      // The printed menu lists some dishes twice (Butter Chicken as a main and a takeaway,
      // one till item): show each once, in the first tab that has it.
      const k = item.name.toLowerCase();
      if (printedSeen.has(k)) return false;
      printedSeen.add(k);
      return true;
    });
    tabs.push({ id: tab.id, name: tab.name, group: tab.group, blurb: tab.blurb, items });
  }

  // Till items the printed menu doesn't list: grouped across the whole till into one row
  // per drink (all its sizes), then each row goes to exactly one tab. A drink typed several
  // ways ("BARCADI TOTS", "Bacardi Tots") or filed oddly can never appear twice.
  if (live) {
    const printedKeys = new Set(tabs.flatMap((t) => t.items.map((i) => canonicalDrink(i.name).key)));
    const candidates = till.filter((b) => !used.has(b.id) && !isMisfiled(b) && b.price > 0);
    const rows = groupDrinks(candidates, printedKeys, duplicates);
    for (const row of rows) {
      const tab = tabs.find((t) => t.id === row.tabId);
      if (tab) { tab.items.push(row.item); continue; }
      const def = POS_TABS.find((t) => t.id === row.tabId);
      if (def) tabs.push({ id: def.id, name: def.name, group: def.group, blurb: def.blurb, items: [row.item] });
    }
    // Bar tabs in the configured order, items sorted by section then name.
    for (const t of tabs) {
      if (PRINTED_TABS[t.id] && !PRINTED_TABS[t.id].extraFrom) continue;
      const printedCount = (printed as { tabs: PrintedTab[] }).tabs.find((p) => p.id === t.id)?.items.length ?? 0;
      const head = t.items.slice(0, printedCount);
      const tail = t.items.slice(printedCount).sort((x, y) => sectionRank(t.id, x.section) - sectionRank(t.id, y.section) || x.name.localeCompare(y.name));
      t.items = [...head, ...tail];
    }
    const order = [...(printed as { tabs: PrintedTab[] }).tabs.map((p) => p.id), ...POS_TABS.map((p) => p.id)];
    tabs.sort((x, y) => order.indexOf(x.id) - order.indexOf(y.id));
  }

  const groups = (['food', 'drinks', 'bar'] as MenuGroup[])
    .map((g) => ({ id: g, label: GROUP_LABEL[g], tabs: tabs.filter((t) => t.group === g && t.items.length).map((t) => t.id) }))
    .filter((g) => g.tabs.length);

  return { tabs: tabs.filter((t) => t.items.length), groups, live, report, duplicates };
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

/** Which tab a till item belongs to: its detailed category if it has one, else its name. */
function tabFor(b: BoardItem, canonicalName: string): string | undefined {
  for (const [id, cfg] of Object.entries(PRINTED_TABS)) if (cfg.extraFrom && inCats(b, cfg.extraFrom)) return id;
  for (const t of POS_TABS) if (inCats(b, t.from)) return t.id;
  if (DETAILED_CATS.has((b.categoryName ?? '').trim().toUpperCase())) return undefined;
  return drinkTabByName(canonicalName) ?? drinkTabByName(b.name);
}

type DrinkRow = { tabId: string; item: MenuItem };

/** Tabs sold by the tot and the bottle. */
const SPIRIT_TABS = new Set(['whisky', 'single-malt', 'gin', 'vodka-tequila', 'cognac', 'liqueurs']);

/**
 * One row per drink across the whole till: "BARCADI TOTS" + "Bacardi Tots" + "BARCADI 750ML"
 * → Bacardi · Tot 300 · 750 ml 4,000. When the till has the same drink and size twice, the
 * in-stock one wins, then the higher price (a guest is never charged more than the menu says);
 * every such clash is listed in `duplicates` for the venue to clean up in the POS.
 */
function groupDrinks(items: BoardItem[], skipKeys: Set<string>, duplicates: DuplicateRow[]): DrinkRow[] {
  type Acc = { name: string; raw: string; tabId: string; description: string | null; image: string | null; online?: string; sizes: Map<string, BoardItem & { size: { label: string | undefined; order: number } }> };
  const rows = new Map<string, Acc>();
  for (const b of items) {
    const c = canonicalDrink(b.name);
    if (!c.key || skipKeys.has(c.key)) continue;
    const tabId = rows.get(c.key)?.tabId ?? tabFor(b, c.name);
    if (!tabId) continue;
    // A spirit with no size in its name and a pour price ("J.BLACK BARELL 450") is a tot.
    if (!c.size.label && SPIRIT_TABS.has(tabId) && b.price < 1000) c.size = { label: 'Tot', order: 0 };
    const acc: Acc = rows.get(c.key) ?? { name: c.name, raw: b.name, tabId, description: b.description ?? null, image: b.imageUrl ?? null, sizes: new Map() };
    const sizeKey = c.size.label ?? '';
    const prev = acc.sizes.get(sizeKey);
    const madeToOrder = MADE_TO_ORDER_TABS.has(tabId);
    const out = (x: BoardItem) => x.stock === 0 && !madeToOrder;
    if (prev) {
      // Same drink, same size, twice in the till.
      const keepNew = (out(prev) && !out(b)) || (out(prev) === out(b) && b.price > prev.price);
      duplicates.push({ drink: c.name, size: c.size.label ?? null, kept: keepNew ? b.name : prev.name, keptPrice: keepNew ? b.price : prev.price, dropped: keepNew ? prev.name : b.name, droppedPrice: keepNew ? prev.price : b.price });
      if (!keepNew) continue;
    }
    acc.sizes.set(sizeKey, { ...b, size: c.size });
    if (!acc.description && b.description) acc.description = b.description;
    if (!acc.image && b.imageUrl) acc.image = b.imageUrl;
    if (b.online && !acc.online) acc.online = b.id;
    rows.set(c.key, acc);
  }

  const out: DrinkRow[] = [];
  for (const [key, acc] of rows) {
    const madeToOrder = MADE_TO_ORDER_TABS.has(acc.tabId);
    const sized = [...acc.sizes.values()].sort((a, b) => a.size.order - b.size.order);
    const hasOtherSizes = sized.some((x) => x.size.label);
    const prices: MenuPrice[] = sized.map((x) => ({
      // An unsized row beside sized ones is the full bottle.
      label: x.size.label ?? (hasOtherSizes ? 'Bottle' : undefined),
      price: x.price,
      posId: x.id,
      soldOut: x.stock === 0 && !madeToOrder,
    }));
    if (!prices.some((p) => !p.soldOut)) continue; // nothing of it left
    const item: MenuItem = {
      id: key.replace(/ /g, '-'),
      name: acc.name,
      description: acc.description,
      prices,
      ...photoFor(
        acc.tabId,
        acc.image,
        (photos.drinks as Photos)[key.replace(/ /g, '-')] ?? brandPhoto(acc.name, acc.tabId) ?? brandPhoto(acc.raw, acc.tabId),
        sectionFor(acc.tabId, acc.name),
      ),
      orderId: prices.length === 1 ? acc.online : undefined,
      section: sectionFor(acc.tabId, acc.name),
    };
    out.push({ tabId: acc.tabId, item });
  }
  return out;
}

// ─── Photos ───────────────────────────────────────────────────────────────────

type Photo = { s: string; l: string; own?: boolean };
type Photos = Record<string, Photo>;
const BRANDS = (photos.brands as Array<{ key: string; match: string; cocktail: boolean }>).map((b) => ({ ...b, re: new RegExp(b.match, 'i') }));

/** The till's own photo first, then the item's photo, then its style's (white wine…), then the category's. */
function photoFor(tabId: string, tillImage: string | null | undefined, own: Photo | undefined, section?: string): Pick<MenuItem, 'image' | 'imageLarge' | 'imageGeneric' | 'imageOwn'> {
  if (tillImage) return { image: tillImage, imageLarge: tillImage };
  if (own) return { image: own.s, imageLarge: own.l, imageOwn: own.own };
  const style = section ? (photos.styles as Photos | undefined)?.[`${tabId}-${section.toLowerCase().replace(/[^a-z]+/g, '-')}`] : undefined;
  if (style) return { image: style.s, imageLarge: style.l, imageGeneric: true };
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
