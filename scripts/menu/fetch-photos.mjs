// Downloads the menu photos chosen in scripts/menu/photo-picks.json and writes small web
// copies plus lib/menu/photos.json (which photo belongs to what, and its credit).
//
//   node scripts/menu/fetch-photos.mjs
//
// photo-picks.json keys:  item:<printed dish id>  cat:<menu tab id>  bar:<brand key from bar-photos.json>
//                         drink:<menu id of a till drink>  style:<tab>-<section> (e.g. style:wine-white)
//   { url, landing, title, creator, license, version, licenseUrl, source }   an openly licensed photo
//   { local: "public/tt/menu/item-<id>", source: "printed-menu" }           Triple Two's own photo
//                                                                             (files made by crop-burgers.mjs)
//   { localPhoto: "public/tt/<file>.webp", source: "triple-two" }            any other own photo, used as is
//
// Every outside photo is openly licensed for commercial use with changes (CC BY, CC BY-SA, CC0
// or public domain); the /menu/credits page lists each one.
//
// Per photo:  s  list thumbnail (192 px)   l  large view (tap to enlarge)

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require(require.resolve('sharp', { paths: [process.cwd(), `${process.cwd()}/node_modules/.pnpm/node_modules`] }));

const picks = JSON.parse(readFileSync('scripts/menu/photo-picks.json', 'utf8'));
const bar = JSON.parse(readFileSync('scripts/menu/bar-photos.json', 'utf8'));
const OUT = 'public/tt/menu';
mkdirSync(OUT, { recursive: true });
const UA = { 'User-Agent': 'TripleTwoMenu/1.0' };
const ALLOWED = new Set(['by', 'by-sa', 'cc0', 'pdm']);
const web = (f) => `/${f.replace(/^public\//, '')}`;
const bucket = (ns) => ({ item: 'items', cat: 'cats', bar: 'bar', drink: 'drinks', style: 'styles' })[ns] ?? 'bar';

// drinks: one till drink by its canonical menu id; styles: a stand-in per style (white wine…).
const photos = { items: {}, cats: {}, bar: {}, drinks: {}, styles: {}, brands: [], credits: [] };
let fetched = 0;
for (const [key, p] of Object.entries(picks)) {
  if (key.startsWith('_') || !p) continue;
  const ns = key.slice(0, key.indexOf(':'));
  const id = key.slice(key.indexOf(':') + 1);

  if (p.local) {
    // Triple Two's own photo, exactly as printed (see crop-burgers.mjs).
    photos[bucket(ns)][id] = { s: web(`${p.local}-192.webp`), l: web(`${p.local}-orig.webp`), own: true };
    continue;
  }
  if (p.localPhoto) {
    photos[bucket(ns)][id] = { s: web(p.localPhoto), l: web(p.localPhoto), own: true };
    continue;
  }
  if (!ALLOWED.has(p.license)) throw new Error(`${key}: licence ${p.license} is not allowed for a commercial menu`);

  const slug = `${ns}-${id}`.replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  const small = `${OUT}/${slug}-192.webp`;
  const large = `${OUT}/${slug}-640.webp`;
  const bottle = p.source === 'openfoodfacts';

  if (!existsSync(small) || !existsSync(large)) {
    // Wikimedia: ask for a 1280 px copy (not the camera original) and go slowly, or it answers 429.
    const url = p.source === 'wikimedia' && p.url.includes('upload.wikimedia.org')
      ? `https://commons.wikimedia.org/w/thumb.php?f=${encodeURIComponent(decodeURIComponent(p.url.split('/').pop()))}&w=1280`
      : p.url;
    if (p.source === 'wikimedia') await new Promise((r) => setTimeout(r, 1500));
    let res;
    try { res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60_000) }); } catch (e) { console.error(`${key}: ${e.message}`); continue; }
    if (!res.ok) { console.error(`${key}: HTTP ${res.status} for ${p.url}`); continue; }
    const buf = Buffer.from(await res.arrayBuffer());
    if (bottle) {
      // Product photos on white: the whole bottle, fitted, never cut off.
      await sharp(buf).rotate().resize(192, 192, { fit: 'contain', background: '#f4f1ea' }).webp({ quality: 74 }).toFile(small);
      await sharp(buf).rotate().resize(640, 640, { fit: 'contain', background: '#f4f1ea' }).webp({ quality: 78 }).toFile(large);
    } else {
      // Dishes and drinks: a square crop around the most interesting part (the food).
      await sharp(buf).rotate().resize(192, 192, { fit: 'cover', position: 'attention' }).webp({ quality: 74 }).toFile(small);
      await sharp(buf).rotate().resize(640, 640, { fit: 'cover', position: 'attention' }).webp({ quality: 78 }).toFile(large);
    }
    fetched++;
  }
  photos[bucket(ns)][id] = { s: web(small), l: web(large) };
  photos.credits.push({
    photo: web(small), title: p.title || null, creator: p.creator || null, source: p.source,
    landing: p.landing, license: p.license, version: p.version ?? null, licenseUrl: p.licenseUrl ?? null,
  });
}
// The till-name rules for bar rows travel with the photos.
photos.brands = bar.brands.filter((b) => photos.bar[b.key]).map((b) => ({ key: b.key, match: b.match, cocktail: b.src === 'ov' }));
writeFileSync('lib/menu/photos.json', JSON.stringify(photos, null, 1) + '\n');
console.log(`photos: ${Object.keys(photos.items).length} dishes, ${Object.keys(photos.cats).length} categories, ${Object.keys(photos.bar).length} bar; ${fetched} downloaded; ${photos.credits.length} credits`);
