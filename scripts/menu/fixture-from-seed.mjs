// Test fixture: the Triple Two POS price list as it was in chains-API's
// seed-tripletwo.cjs (its section comments are the POS categories). Used only
// by tests, so the matcher is checked against real till names and prices.
//   node scripts/menu/fixture-from-seed.mjs ../chains-API/seed-tripletwo.cjs
import { readFileSync, writeFileSync } from 'node:fs';

const text = readFileSync(process.argv[2], 'utf8');
const ROW = /^\s*\['([^']*)',\s*(\d+),\s*(\d+)(?:,\s*(true|false))?\]/;
let cat = null;
let n = 0;
const items = [];
// Some names in the seed contain a line break before the closing quote; join them.
for (const line of text.replace(/\r?\n',/g, "',").split('\n')) {
  const sec = line.match(/\/\/ ── (.+?) ──/);
  if (sec) { cat = sec[1].trim(); continue; }
  const row = line.match(ROW);
  if (!row || !cat) continue;
  const stock = Number(row[3]);
  items.push({
    id: `seed-${++n}`,
    name: row[1].trim(),
    price: Number(row[2]),
    categoryName: cat,
    stock: stock >= 999990 ? null : stock,
    isActive: row[4] !== 'false',
    online: true,
  });
}
writeFileSync(
  new URL('../../tests/fixtures/tripletwo-pos.json', import.meta.url),
  '[\n' + items.map((i) => JSON.stringify(i)).join(',\n') + '\n]\n',
);
console.log(items.length, 'items,', new Set(items.map((i) => i.categoryName)).size, 'categories');
