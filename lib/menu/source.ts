// Fetches the till price list for the QR menu and builds the menu (server only).
//
// /pos/public/menu/board → every active till item with its in-house price, including
// items not sold online (chains-API branch feat/menu-board). Until that endpoint
// is live, the normal online menu is used, which only has "show online" items.
// No Chains key (local dev, demo) → the printed menu with printed prices.

import { cache } from 'react';
import { chainsGet } from '@/lib/chains/client';
import { buildMenu, type Menu } from './build';
import type { BoardItem } from './match';

const HAS_CHAINS = !!(process.env.CHAINS_API_URL && process.env.CHAINS_STOREFRONT_KEY);
export const MENU_TAG = 'chains-menu';

type OnlineItem = { id: string; name: string; description?: string | null; price: number; imageUrl?: string | null; categoryName?: string | null; subcategoryName?: string | null; stock?: number | null };

async function loadBoard(): Promise<BoardItem[] | null> {
  // Development only: preview the menu from a saved till price list (e.g. tests/fixtures/tripletwo-pos.json).
  if (process.env.NODE_ENV !== 'production' && process.env.MENU_BOARD_FILE) {
    const { readFile } = await import('node:fs/promises');
    return JSON.parse(await readFile(process.env.MENU_BOARD_FILE, 'utf8')) as BoardItem[];
  }
  if (!HAS_CHAINS) return null;
  try {
    const board = await chainsGet<{ items: BoardItem[] }>('/pos/public/menu/board', { revalidate: 60, tags: [MENU_TAG] });
    if (Array.isArray(board?.items)) return board.items;
  } catch {
    /* endpoint not deployed yet: fall through */
  }
  try {
    const items = await chainsGet<OnlineItem[]>('/pos/public/menu', { revalidate: 60, tags: [MENU_TAG] });
    return (Array.isArray(items) ? items : []).map((i) => ({
      id: i.id, name: i.name, price: i.price, description: i.description ?? null, imageUrl: i.imageUrl ?? null,
      categoryName: i.categoryName ?? null, subcategoryName: i.subcategoryName ?? null,
      // The online menu reports free stock; huge numbers mean "not counted".
      stock: i.stock == null || i.stock > 999_000 ? null : i.stock,
      online: true,
    }));
  } catch {
    return null; // till unreachable: printed menu rather than an empty page
  }
}

/** One build per request, however many components ask. */
export const getMenu = cache(async (): Promise<Menu> => buildMenu(await loadBoard()));
