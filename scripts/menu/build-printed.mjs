// Turns the transcription of Triple Two's printed menu (the 10 PNG pages of
// github.com/easel34/222menu, typed up into scripts/menu/transcribed.json) into
// lib/menu/printed.json: tidy names, spelling fixes, stable ids, menu tabs.
//
// The printed menu decides WHICH dishes show and in what order, plus their
// descriptions. Prices on the live site always come from the Chains POS; the
// printed price is kept only as a fallback for demo mode and for the link report.
//
//   node scripts/menu/build-printed.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const src = JSON.parse(readFileSync(here('./transcribed.json'), 'utf8'));

// Menu tab for each printed section, in the order the tabs appear.
const TABS = [
  { id: 'flames',     name: '222 Flames',     group: 'food',   from: ['222 Flames'], blurb: 'Nyama choma, dry fry and wet fry, by the half or full kilo.' },
  { id: 'mains',      name: 'Mains',          group: 'food',   from: ['Main Course'] },
  { id: 'burgers',    name: "Uncle B's Burgers", group: 'food', from: ['Burgers'] },
  { id: 'takeaways',  name: 'Takeaways',      group: 'food',   from: ['Takeaways'] },
  { id: 'comfort',    name: 'Comfort Food',   group: 'food',   from: ['Comfort Food'] },
  { id: 'biting',     name: 'Bitings',        group: 'food',   from: ['Biting'] },
  { id: 'seafood',    name: 'Seafood',        group: 'food',   from: ['Seafood'] },
  { id: 'salads',     name: 'Salads',         group: 'food',   from: ['Salads'] },
  { id: 'soups',      name: 'Soups',          group: 'food',   from: ['Soups'] },
  { id: 'sides',      name: 'Chips & Sides',  group: 'food',   from: ['Chips'] },
  { id: 'juices',     name: 'Fresh Juices',   group: 'drinks', from: ['Fresh Juices'] },
  { id: 'smoothies',  name: 'Smoothies & Shakes', group: 'drinks', from: ['Smoothies and Milkshakes'] },
  { id: 'hot-drinks', name: 'Hot Drinks',     group: 'drinks', from: ['Hot Beverages'] },
];

// Spelling fixes only: names and recipes stay as Triple Two wrote them.
const FIXES = [
  [/\bnun\b/gi, 'naan'], [/\bBonless\b/g, 'Boneless'], [/\bcarmelized\b/gi, 'caramelised'],
  [/\bcanjun\b/gi, 'Cajun'], [/\bprinkled\b/gi, 'sprinkled'], [/\bThine\b/g, 'Thin'],
  [/Tumeric,\s*rec Pepper/gi, 'Turmeric, Red Pepper'], [/\bTumeric\b/gi, 'Turmeric'],
  [/Creek Yougurt/gi, 'Greek Yoghurt'], [/\bHibisus\b/gi, 'Hibiscus'], [/\bTripple\b/gi, 'Triple'],
  [/\bChe\?\?dar\b/gi, 'Cheddar'], [/\bChedar\b/gi, 'Cheddar'], [/\bjet fried\b/gi, 'stir fried'],
  [/baby spinach, baby spinach/gi, 'baby spinach'],
];
// Name corrections where the printed name is clearly a typo of the dish the POS sells.
const RENAME = {
  'TERIYAKI CHOMA SAUCE': 'Teriyaki Choma Sausage',
  'Pineapple, Mint': 'Pineapple Mint',
  'BERRY OATMEAL  MILKSHAKE': 'Berry Oatmeal Milkshake',
  'PEANUT BUTTER  BANANA OATMEAL MILKSHAKE': 'Peanut Butter Banana Oatmeal Milkshake',
  'SPICED BEEF SKEWERS(5PCS)': 'Spiced Beef Skewers (5 pcs)',
  'ZANZIBARI COCONUT CURRY(FISH OR CHICKEN)': 'Zanzibari Coconut Curry (Fish or Chicken)',
};

const SMALL = new Set(['and', 'or', 'with', 'of', 'in', 'the', 'a']);
function titleCase(s) {
  return s.toLowerCase().split(/(\s+|\(|\/)/).map((w, i) => {
    if (!w.trim() || w === '(' || w === '/') return w;
    if (w === '(v)') return '(V)';
    if (i > 0 && SMALL.has(w)) return w;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join('').replace(/\(v\)/i, '(V)').replace(/\bbbq\b/i, 'BBQ').replace(/^222\b/, '222');
}
const fix = (s) => FIXES.reduce((acc, [re, to]) => acc.replace(re, to), s ?? '').replace(/\s+/g, ' ').replace(/\s+,/g, ',').trim();
const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const tabs = TABS.map(({ from, ...t }) => ({ ...t, items: [] }));
const used = new Set();
for (const it of src.items) {
  const tab = tabs[TABS.findIndex((t) => t.from.includes(it.category))];
  if (!tab) throw new Error(`No tab for section ${it.category}`);
  const name = fix(RENAME[it.name] ?? titleCase(it.name.replace(/\s+/g, ' ')));
  const clean = name.replace(/\s*\(V\)/, '');
  let id = slug(clean);
  if (used.has(id)) id = `${id}-${tab.id}`; // Butter Chicken is printed twice (takeaway and main)
  used.add(id);
  const vegetarian = /\(v\)/i.test(name);
  tab.items.push({
    id,
    name: clean,
    description: fix(it.description) || null,
    vegetarian: vegetarian || undefined,
    printedPrice: it.price ?? null,
    variants: (it.variants ?? []).map((v) => ({ label: fix(v.label), printedPrice: v.price })),
  });
}

const out = {
  source: 'github.com/easel34/222menu (printed menu pages 9-18), typed up 28 Nov 2026',
  tabs,
};
writeFileSync(here('../../lib/menu/printed.json'), JSON.stringify(out, null, 1) + '\n');
console.log(tabs.map((t) => `${t.id}: ${t.items.length}`).join('\n'));
