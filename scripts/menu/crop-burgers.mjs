// Uncle B's six burger photos, taken from the printed menu page (222menu 18.png,
// 1686×2528) EXACTLY as they are: original pixels, original framing, nothing resized,
// padded or recoloured in the original copy.
//
//   public/tt/menu/item-<id>-orig.webp   the burger as printed (near-lossless, native size)
//   public/tt/menu/item-<id>-192.webp    the same picture scaled down for the menu list
//
//   node scripts/menu/crop-burgers.mjs <path to 18.png>
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require(require.resolve('sharp', { paths: [process.cwd(), `${process.cwd()}/node_modules/.pnpm/node_modules`] }));

const src = process.argv[2];
if (!src) throw new Error('usage: node scripts/menu/crop-burgers.mjs <path to 18.png>');
const meta = await sharp(src).metadata();
if (meta.width !== 1686 || meta.height !== 2528) throw new Error(`expected the 1686×2528 page, got ${meta.width}×${meta.height}`);

// Boxes in the page's own pixels: each burger photo, left column, between the divider lines.
const BOXES = [
  ['the-boss-burger', 562, 992],
  ['classic-cheese-burger', 1015, 1317],
  ['bacon-cheese-burger', 1341, 1652],
  ['barbecue-bacon-cheese-burger', 1675, 1987],
  ['double-cheese-burger', 2009, 2298],
  ['chicken-cheese-burger', 2310, 2528],
];
for (const [id, top, bottom] of BOXES) {
  const box = { left: 76, top, width: 556, height: bottom - top };
  const exact = sharp(src).extract(box);
  await exact.clone().webp({ nearLossless: true, quality: 92 }).toFile(`public/tt/menu/item-${id}-orig.webp`);
  await exact.clone().resize({ width: 240 }).webp({ quality: 82 }).toFile(`public/tt/menu/item-${id}-192.webp`);
  console.log(id, `${box.width}×${box.height}`);
}
