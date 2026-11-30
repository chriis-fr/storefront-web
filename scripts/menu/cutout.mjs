// Background removal for the 3D stage, without any model: the background is flood-filled
// from the picture's edges for as long as the colour stays close to the edge colour.
// Works for photos on a plain or gently textured background (the printed menu's dark
// burger page, product photos on white). The subject's own pixels are never changed;
// only the background's alpha goes to 0, with a 1–2 px soft edge.

/**
 * @param {Buffer} rgba  raw RGBA pixels
 * @param {number} w
 * @param {number} h
 * @param {{ tolerance?: number, step?: number }} opts
 *   tolerance: max colour distance from the average edge colour (0–441)
 *   step: max colour change between neighbouring background pixels (follows gradients/texture)
 *   solid: fill everything between the subject's outer edges (for solid subjects)
 * @returns {Buffer} RGBA with the background made transparent
 */
export function cutout(rgba, w, h, { tolerance = 60, step = 18, solid = false } = {}) {
  const n = w * h;
  const px = (i) => [rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // Average colour of the border = the background colour.
  let sum = [0, 0, 0], cnt = 0;
  const border = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) border.push(y * w, y * w + w - 1);
  for (const i of border) { const p = px(i); sum = sum.map((s, k) => s + p[k]); cnt++; }
  const bg = sum.map((s) => s / cnt);

  const isBg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0, tail = 0;
  for (const i of border) if (!isBg[i] && dist(px(i), bg) <= tolerance) { isBg[i] = 1; queue[tail++] = i; }
  while (head < tail) {
    const i = queue[head++];
    const x = i % w, y = (i / w) | 0;
    const here = px(i);
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
      if (j < 0 || isBg[j]) continue;
      const p = px(j);
      if (dist(p, bg) <= tolerance && dist(p, here) <= step) { isBg[j] = 1; queue[tail++] = j; }
    }
  }

  // Solid subjects (a burger, a bottle): anything between the subject's outermost pixels,
  // both across the row and down the column, is subject. Recovers dark parts (a patty)
  // that look like the background.
  if (solid) {
    const rowL = new Int32Array(h).fill(-1), rowR = new Int32Array(h).fill(-1);
    const colT = new Int32Array(w).fill(-1), colB = new Int32Array(w).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (isBg[y * w + x]) continue;
      if (rowL[y] < 0) rowL[y] = x; rowR[y] = x;
      if (colT[x] < 0) colT[x] = y; colB[x] = y;
    }
    // Even out the edge over a few neighbouring rows/columns so one badly read row
    // doesn't leave a slit along the side of the patty.
    const smooth = (lo, hi, len, k) => {
      const L = new Int32Array(len).fill(-1), H = new Int32Array(len).fill(-1);
      for (let a = 0; a < len; a++) {
        if (lo[a] < 0) continue;
        let l = lo[a], r = hi[a];
        for (let b = Math.max(0, a - k); b <= Math.min(len - 1, a + k); b++) if (lo[b] >= 0) { l = Math.min(l, lo[b]); r = Math.max(r, hi[b]); }
        L[a] = l; H[a] = r;
      }
      return [L, H];
    };
    const [sL, sR] = smooth(rowL, rowR, h, 6);
    const [sT, sB] = smooth(colT, colB, w, 6);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!isBg[i]) continue;
      const inRow = sL[y] >= 0 && x > sL[y] && x < sR[y] && (x > rowL[y] - 2 && x < rowR[y] + 2 || colT[x] >= 0 && y > sT[x] && y < sB[x]);
      const inCol = sT[x] >= 0 && y > sT[x] && y < sB[x];
      if (inRow && inCol) isBg[i] = 0;
    }
    open(isBg, w, h, 3);      // thin lines (a page divider touching the bun) are removed
    keepLargest(isBg, w, h);  // then only the subject itself is kept
  }

  // Close pin-holes: a foreground pixel with 3+ background neighbours is background.
  const out = Buffer.from(rgba);
  for (let i = 0; i < n; i++) {
    if (isBg[i] || rgba[i * 4 + 3] === 0) { out[i * 4 + 3] = 0; continue; }
    const x = i % w, y = (i / w) | 0;
    let near = 0;
    if (x > 0 && isBg[i - 1]) near++;
    if (x < w - 1 && isBg[i + 1]) near++;
    if (y > 0 && isBg[i - w]) near++;
    if (y < h - 1 && isBg[i + w]) near++;
    // Soft edge: pixels touching the background are half transparent.
    if (near >= 3) out[i * 4 + 3] = 0;
    else if (near > 0) out[i * 4 + 3] = Math.min(out[i * 4 + 3], 150);
  }
  return out;
}

/** Morphological opening of the subject: shrink by r, grow by r. Removes anything thinner than 2r. */
function open(isBg, w, h, r) {
  const pass = (src, grow) => {
    const out = new Uint8Array(src);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (grow ? !src[i] : src[i]) continue;
      // shrink: a subject pixel near background becomes background; grow: the reverse
      let hit = false;
      for (let dy = -r; dy <= r && !hit; dy++) for (let dx = -r; dx <= r; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        if (grow ? !src[yy * w + xx] : src[yy * w + xx]) { hit = true; break; }
      }
      if (hit) out[i] = grow ? 0 : 1;
    }
    return out;
  };
  const shrunk = pass(isBg, false);
  const grown = pass(shrunk, true);
  isBg.set(grown);
}

/** Keeps the large connected subject areas; small islands become background. */
function keepLargest(isBg, w, h) {
  const label = new Int32Array(w * h).fill(0);
  const stack = new Int32Array(w * h);
  let best = 0, bestSize = 0, next = 0;
  const sizes = [0];
  for (let s = 0; s < w * h; s++) {
    if (isBg[s] || label[s]) continue;
    next++;
    let top = 0, size = 0;
    stack[top++] = s; label[s] = next;
    while (top) {
      const i = stack[--top]; size++;
      const x = i % w, y = (i / w) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (j >= 0 && !isBg[j] && !label[j]) { label[j] = next; stack[top++] = j; }
      }
    }
    sizes[next] = size;
    if (size > bestSize) { bestSize = size; best = next; }
  }
  // Keep every piece at least 10% the size of the largest (a burger split by a dark band
  // between patties stays whole); drop small islands such as a page divider line.
  for (let i = 0; i < w * h; i++) if (!isBg[i] && sizes[label[i]] < bestSize * 0.1) isBg[i] = 1;
}

/** Share of pixels kept as subject (a sanity check: near 0 or 1 means the cut failed). */
export function keptShare(rgba) {
  let kept = 0;
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] > 0) kept++;
  return kept / (rgba.length / 4);
}
