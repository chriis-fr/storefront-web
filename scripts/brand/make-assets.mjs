// Small, fast web copies of Triple Two's own photos and logo (public/tt/).
// Source files: public/hero.jpeg (the bar), public/logo.jpg (white on black),
// plus a folder of venue photos (see below). Re-run after adding photos.
//   node scripts/brand/make-assets.mjs

import { mkdirSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// sharp ships with Next.js (not a direct dependency), so find it inside pnpm's store.
const require = createRequire(import.meta.url);
const sharp = require(require.resolve('sharp', { paths: [process.cwd(), `${process.cwd()}/node_modules/.pnpm/node_modules`] }));

const pub = (p) => fileURLToPath(new URL(`../../public/${p}`, import.meta.url));
mkdirSync(pub('tt'), { recursive: true });

// Hero: the bar at night. Portrait original 2268×4032.
for (const w of [480, 900, 1400]) {
  await sharp(pub('hero.jpeg')).rotate().resize({ width: w }).webp({ quality: 72 }).toFile(pub(`tt/hero-bar-${w}.webp`));
}

// Logo: white strokes on black → white logo with real transparency (alpha = brightness).
// Crop box from the pixels themselves (sharp's trim stops at the first gap and
// keeps only the "222").
const grey = sharp(pub('logo.jpg')).greyscale();
const { data, info } = await grey.clone().raw().toBuffer({ resolveWithObject: true });
let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0;
for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
  if (data[y * info.width + x] > 80) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
}
const pad = 10;
const trimmed = await grey.clone()
  .extract({ left: Math.max(0, x0 - pad), top: Math.max(0, y0 - pad), width: Math.min(info.width, x1 + pad) - Math.max(0, x0 - pad), height: Math.min(info.height, y1 + pad) - Math.max(0, y0 - pad) })
  .toBuffer();
// White pixels whose opacity is the logo's brightness (built by hand: joinChannel
// on a generated canvas loses the aspect ratio).
const g = await sharp(trimmed).raw().toBuffer({ resolveWithObject: true });
const rgba = Buffer.alloc(g.info.width * g.info.height * 4);
for (let i = 0; i < g.info.width * g.info.height; i++) {
  rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = 255;
  rgba[i * 4 + 3] = g.data[i * g.info.channels];
}
for (const h of [96, 240]) {
  await sharp(rgba, { raw: { width: g.info.width, height: g.info.height, channels: 4 } })
    .resize({ height: h }).png({ compressionLevel: 9 }).toFile(pub(`tt/logo-white-${h}.png`));
}
// Icons (logo on black, square) for the browser tab and the home-screen app.
for (const s of [48, 192, 512]) {
  await sharp(trimmed).resize({ width: Math.round(s * 0.82), height: Math.round(s * 0.82), fit: 'contain', background: '#000' })
    .extend({ top: Math.round(s * 0.09), bottom: s - Math.round(s * 0.82) - Math.round(s * 0.09), left: Math.round(s * 0.09), right: s - Math.round(s * 0.82) - Math.round(s * 0.09), background: '#000' })
    .png().toFile(pub(`tt/icon-${s}.png`));
}

// Venue photos: a folder of JPEGs (iPhone HEIC → JPEG first; originals stay out of the repo)
// → public/tt/photos/<name>-{480,960}.webp. Pass the folder as the first argument; defaults
// to public/tt/src/. File names become the photo names (pool-table.jpg → pool-table-960.webp).
const srcDir = process.argv[2] ?? pub('tt/src');
if (existsSync(srcDir)) {
  mkdirSync(pub('tt/photos'), { recursive: true });
  for (const f of readdirSync(srcDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))) {
    const name = f.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    for (const w of [480, 960]) {
      await sharp(`${srcDir}/${f}`).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 70 }).toFile(pub(`tt/photos/${name}-${w}.webp`));
    }
  }
}
console.log('done');
