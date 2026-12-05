// The online shop ("Order online") shows exactly what the QR menu shows: the same names,
// prices, categories and photos. The till list itself has duplicates, typing slips
// ("GLENFIDICH 12YRS TOT"), KSh 0 buttons, rooms and fees, so the shop is built from the
// menu rather than the raw till list. Ordering still uses the till item's own id.

import type { CategoryNode, ProductPage, StorefrontProduct } from '@/lib/types';
import { getMenu } from '@/lib/menu/source';

type ShopEntry = { name: string; image: string | null; generic: boolean; tabId: string; tabName: string; rank: number };

/** Till id → how the menu shows it. */
async function menuIndex(): Promise<{ byId: Map<string, ShopEntry>; tabs: Array<{ id: string; name: string }> }> {
  const menu = await getMenu();
  const byId = new Map<string, ShopEntry>();
  let rank = 0;
  for (const tab of menu.tabs) {
    for (const item of tab.items) {
      for (const p of item.prices) {
        if (!p.posId || p.price == null || p.price <= 0 || byId.has(p.posId)) continue;
        byId.set(p.posId, {
          name: p.label && item.prices.length > 1 ? `${item.name} (${p.label})` : p.label ? `${item.name} ${p.label}` : item.name,
          image: item.imageLarge ?? item.image ?? null,
          generic: !!item.imageGeneric,
          tabId: tab.id,
          tabName: tab.name,
          rank: rank++,
        });
      }
    }
  }
  const tabs = menu.tabs.filter((t) => t.items.some((i) => i.prices.some((p) => p.posId && byId.has(p.posId)))).map((t) => ({ id: t.id, name: t.name }));
  return { byId, tabs };
}

/** Keeps only till items that are on the menu, named, photographed and filed as the menu does. */
export async function dressProducts(raw: StorefrontProduct[]): Promise<StorefrontProduct[]> {
  const { byId } = await menuIndex();
  const out: Array<StorefrontProduct & { _rank: number }> = [];
  for (const p of raw) {
    const m = byId.get(p.id);
    if (!m) continue;
    out.push({
      ...p,
      name: m.name,
      price: p.price,
      // A photo of this very item, or none: a category stand-in looks like a promise we can't keep.
      primary_image_url: m.generic ? p.primary_image_url : (m.image ?? p.primary_image_url),
      images: undefined,
      meta: { ...(p.meta ?? {}), categoryId: m.tabId, categoryName: m.tabName, subcategoryId: null, subcategoryName: null },
      _rank: m.rank,
    });
  }
  return out.sort((a, b) => a._rank - b._rank).map(({ _rank, ...p }) => p);
}

export async function shopCategories(): Promise<CategoryNode[]> {
  const { tabs } = await menuIndex();
  return tabs.map((t) => ({ id: t.id, name: t.name, type: 'main' as const, parentId: null }));
}

export function shopPage(all: StorefrontProduct[], opts: { category?: string; q?: string; page?: number; limit?: number }): ProductPage {
  const q = opts.q?.trim().toLowerCase();
  const list = all.filter((p) => {
    const meta = p.meta as { categoryId?: string; categoryName?: string } | undefined;
    if (opts.category && meta?.categoryId !== opts.category) return false;
    return !q || p.name.toLowerCase().includes(q) || String(meta?.categoryName ?? '').toLowerCase().includes(q);
  });
  const pageSize = opts.limit ?? 24;
  const page = Math.max(1, opts.page ?? 1);
  return { products: list.slice((page - 1) * pageSize, page * pageSize), total: list.length, page, pageSize };
}
