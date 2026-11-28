// Links a dish on the printed menu to the item the till (Chains POS) sells, by name.
// Till names are typed by staff ("HONEY CHICKEN MUSTARD SANDWITCH", "passsion. wings"),
// so names are normalised to word sets and compared with a weighted overlap score.
// Common words (chicken, juice, burger…) count half, so "Chicken Salad" does not
// match "Chicken Caesar Salad", while "Passion Chicken Wings" still finds "passsion. wings".
// Anything the score can't settle goes in lib/menu/links.json.

export type BoardItem = {
  id: string;
  name: string;
  /** In-house till price. The QR menu shows this, never an online-only discount. */
  price: number;
  categoryName: string | null;
  subcategoryName?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  /** null = stock not counted (made to order). */
  stock: number | null;
  /** Also sold on the online shop (POS "show online"). */
  online: boolean;
};

const PHRASES: Array<[RegExp, string]> = [
  [/sandwitch/g, 'sandwich'],
  [/\brap\b/g, 'wrap'],
  [/pas{2,}ion/g, 'passion'],
  [/pineaple/g, 'pineapple'],
  [/oat\s*meal/g, 'oatmeal'],
  [/\bbbq\b/g, 'barbecue'],
  [/\bkuku\b/g, 'chicken'],
  [/\btropical\b/g, 'tropic'],
  [/water\s*lemon|water\s*melon/g, 'watermelon'],
  [/chilli/g, 'chili'],
  [/butter\s*nut/g, 'butternut'],
  [/primo burger/g, 'prime burger'],
  [/sauted?\b/g, 'saute'],
  // Weights: "(1/2KG)", "1/2", "1 KG", "1kg" → halfkg / 1kg / quarterkg / threequarterkg
  [/\b1\/2\s*(kg)?/g, ' halfkg '],
  [/\b1\/4\s*(kg)?/g, ' quarterkg '],
  [/\b3\/4\s*(kg)?/g, ' threequarterkg '],
  [/\b(\d+)\s*kg\b/g, ' $1kg '],
  [/\b\d+\s*pcs\b/g, ' '],
];

const STOP = new Set(['and', 'or', 'with', 'the', 'a', 'of', 'in', 'our', 'single', 'regular', 'v']);
/** Words that say what kind of dish it is rather than which one: half weight. */
const COMMON = new Set(['chicken', 'beef', 'fish', 'pork', 'goat', 'juice', 'tea', 'burger', 'chip', 'soup', 'salad', 'milkshake', 'sauce', 'creamy']);

export function tokens(name: string): Set<string> {
  let s = name.toLowerCase().replace(/&/g, ' and ');
  for (const [re, to] of PHRASES) s = s.replace(re, to);
  const out = new Set<string>();
  for (let w of s.split(/[^a-z0-9]+/)) {
    if (!w || STOP.has(w) || /^\d+$/.test(w)) continue;
    if (w.length > 3 && w.endsWith('es') && /(ch|sh|ss|x|o)es$/.test(w)) w = w.slice(0, -2);
    else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
    out.add(w);
  }
  return out;
}

const weight = (w: string) => (COMMON.has(w) ? 0.5 : 1);

/** 0…1: weighted share of words the two names have in common. */
export function similarity(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  let union = 0;
  for (const w of new Set([...a, ...b])) {
    const x = weight(w);
    union += x;
    if (a.has(w) && b.has(w)) inter += x;
  }
  return union ? inter / union : 0;
}

export const MATCH_THRESHOLD = 0.75;

export type MatchResult = {
  item: BoardItem | null;
  score: number;
  /** Other till items that scored just as well (two items with the same name). */
  ties: BoardItem[];
};

/**
 * Best till item for a printed dish name. `preferCategories` breaks ties in favour
 * of the till category the menu tab belongs to (the till has "Berry oatmeal
 * milkshake" under both Fresh Juices and Smoothies).
 */
export function bestMatch(name: string, board: BoardItem[], preferCategories: string[] = []): MatchResult {
  const want = tokens(name);
  const prefer = new Set(preferCategories.map((c) => c.toUpperCase()));
  let best: BoardItem[] = [];
  let bestScore = 0;
  for (const item of board) {
    const score = similarity(want, tokens(item.name));
    if (score > bestScore + 1e-9) { best = [item]; bestScore = score; }
    else if (Math.abs(score - bestScore) < 1e-9 && score > 0) best.push(item);
  }
  if (bestScore < MATCH_THRESHOLD || !best.length) return { item: null, score: bestScore, ties: [] };
  const inPreferred = best.filter((i) => prefer.has((i.categoryName ?? '').toUpperCase()));
  const pool = inPreferred.length ? inPreferred : best;
  return { item: pool[0], score: bestScore, ties: pool.slice(1) };
}

// ─── Bar list: group till items into one row per drink with size prices ──────

const SIZE = /(\d+(?:\.\d+)?)\s*(ml|cl|ltrs?|litres?|l)\b/i;
const TOT = /\b(tots?|shots?)\s*\d*\b/i;

export type SizeVariant = { label: string | undefined; order: number };

/** "CAPTAIN GOLD TOTS" → base "CAPTAIN GOLD", Tot. "BEEFEATERS PINK750ML" → 750 ml. */
export function splitSize(name: string): { base: string; size: SizeVariant } {
  const tot = name.match(TOT);
  if (tot) return { base: clean(name.replace(TOT, ' ')), size: { label: 'Tot', order: 0 } };
  const m = name.match(SIZE);
  if (m) {
    const n = Number(m[1]);
    const unit = m[2].toLowerCase();
    const ml = unit === 'ml' ? n : unit === 'cl' ? n * 10 : n * 1000;
    const label = ml >= 1000 ? `${ml / 1000} L` : `${ml} ml`;
    return { base: clean(name.replace(SIZE, ' ')), size: { label, order: ml } };
  }
  return { base: clean(name), size: { label: undefined, order: 1 } };
}

function clean(s: string) {
  return s.replace(/\s+/g, ' ').replace(/[\s\-–,]+$/, '').trim();
}

const KEEP_UPPER = /^(XO|VS|VSOP|JW|JB|KC|KWV|IPA|N\/A|BBQ|II|III)$/;
/** Till names are often ALL CAPS: show them in title case, keeping short codes. */
export function displayName(s: string): string {
  if (s !== s.toUpperCase() && s !== s.toLowerCase()) return s; // already mixed case: staff chose it
  return s.split(' ').map((w) => (KEEP_UPPER.test(w.toUpperCase()) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())).join(' ');
}
