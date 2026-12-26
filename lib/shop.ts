// The online shop ("Order online") shows exactly what the QR menu shows: the same names,
// prices, categories and photos. The till list itself has duplicates, typing slips
// ("GLENFIDICH 12YRS TOT"), KSh 0 buttons, rooms and fees, so the shop is built from the
// menu rather than the raw till list. Ordering still uses the till item's own id.

import type { CategoryNode, ProductPage, ProductSize, StorefrontProduct } from '@/lib/types';
import { getMenu } from '@/lib/menu/source';

type ShopEntry = { name: string; groupId: string; groupName: string; size?: string; image: string | null; generic: boolean; tabId: string; tabName: string; rank: number };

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
          groupId: `${tab.id}/${item.id}`,
          groupName: item.name,
          size: p.label,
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
      meta: { ...(p.meta ?? {}), categoryId: m.tabId, categoryName: m.tabName, subcategoryId: null, subcategoryName: null, groupId: m.groupId, groupName: m.groupName, size: m.size },
      _rank: m.rank,
    });
  }
  return out.sort((a, b) => a._rank - b._rank).map(({ _rank, ...p }) => p);
}

/** "Choma 1/2KG" → { group: "Choma", label: "½ kg" }; "750 ml" → { label: "750 ml" }. */
export function splitSizeLabel(raw: string): { group?: string; label: string } {
  const m = raw.trim().match(/^(.*?)\s*\b(1\/2|1\/4|\d+(?:\.\d+)?)\s*kgs?$/i);
  if (!m) return { label: raw.trim() };
  const amount = m[2] === '1/2' ? '½' : m[2] === '1/4' ? '¼' : m[2];
  return { group: m[1].trim() || undefined, label: `${amount} kg` };
}

/** One product per item: Beef once, with its sizes to pick from, instead of six Beef cards. */
export function groupSizes(products: StorefrontProduct[]): StorefrontProduct[] {
  const groups = new Map<string, StorefrontProduct[]>();
  for (const p of products) {
    const key = String((p.meta as { groupId?: string } | undefined)?.groupId ?? p.id);
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return [...groups.values()].map((list) => {
    if (list.length === 1) return list[0];
    const sizes: ProductSize[] = list.map((p) => ({
      id: p.id,
      name: p.name,
      ...splitSizeLabel(String((p.meta as { size?: string }).size ?? 'Regular')),
      price: p.sale_price ?? p.price,
      available: p.is_available !== false,
    }));
    const open = sizes.filter((s) => s.available);
    return {
      ...list[0],
      name: String((list[0].meta as { groupName?: string }).groupName ?? list[0].name),
      description: list.find((p) => p.description)?.description,
      primary_image_url: list.find((p) => p.primary_image_url)?.primary_image_url,
      price: Math.min(...(open.length ? open : sizes).map((s) => s.price)),
      sale_price: null,
      is_on_sale: false,
      is_available: open.length > 0,
      meta: { ...(list[0].meta ?? {}), stock: null },
      sizes,
    };
  });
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
    return !q || p.name.toLowerCase().includes(q) || !!p.sizes?.some((s) => s.name.toLowerCase().includes(q)) || String(meta?.categoryName ?? '').toLowerCase().includes(q);
  });
  const pageSize = opts.limit ?? 24;
  const page = Math.max(1, opts.page ?? 1);
  return { products: list.slice((page - 1) * pageSize, page * pageSize), total: list.length, page, pageSize };
}
