// Room rates for the Rooms page, read from the Triple Two till (the same online menu the
// QR menu uses, cached a minute), so a price change at the till shows here too.
// Only overnight stays and the office day pass are published; short hourly stays and
// discount buttons on the till are left off on purpose.

import { chainsGet } from '@/lib/chains/client';

export type RoomRate = { id: string; label: string; detail: string; price: number | null };

const HAS_CHAINS = !!(process.env.CHAINS_API_URL && process.env.CHAINS_STOREFRONT_KEY);

const RATES: Array<{ id: string; label: string; detail: string; match: RegExp }> = [
  { id: 'night', label: 'Room, 24 hours', detail: 'A double room for the night', match: /^room\s*24\s*h(ou)?rs?$/i },
  { id: 'night-bfast-1', label: 'Room + breakfast for one', detail: '24 hours with an English breakfast', match: /^room\s*24\s*hrs?\s*\+\s*(breakfast|bfast)\s*\(1\)$/i },
  { id: 'night-bfast-2', label: 'Room + breakfast for two', detail: '24 hours with breakfast for two', match: /^room\s*24\s*hrs?\s*\+\s*(breakfast|bfast)\s*\(2\)$/i },
  { id: 'office', label: '222 Cloud Office day pass', detail: 'A quiet desk for the working day', match: /cloud office/i },
];

export async function getRoomRates(): Promise<RoomRate[]> {
  let items: Array<{ name: string; price: number }> = [];
  if (HAS_CHAINS) {
    try {
      const data = await chainsGet<Array<{ name: string; price: number }>>('/pos/public/menu', { revalidate: 60, tags: ['chains-menu'] });
      items = Array.isArray(data) ? data : [];
    } catch { /* till unreachable: rates show as "ask us" */ }
  }
  return RATES.map((r) => {
    const hit = items.find((i) => r.match.test(i.name.trim()) && i.price > 0);
    return { id: r.id, label: r.label, detail: r.detail, price: hit ? hit.price : null };
  });
}
