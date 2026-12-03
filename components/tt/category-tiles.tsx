/* eslint-disable @next/next/no-img-element */
// Menu categories as photo cards, in the manner of a hotel's in-room dining menu:
// the photograph first, a serif name under it, one quiet line. No icons, no badges.
// Server-rendered, no client JavaScript.
import Link from 'next/link';
import type { MenuTab } from '@/lib/menu/build';
import { lookFor } from '@/lib/menu/look';
import photos from '@/lib/menu/photos.json';

const CAT_PHOTOS = photos.cats as Record<string, { s: string; l?: string }>;

type TileTab = Pick<MenuTab, 'id' | 'name' | 'items'> & { group?: MenuTab['group'] };

/** The category's photo: its own, else the first item photo that isn't a stand-in. */
export function categoryPhoto(tab: TileTab): string | null {
  const own = CAT_PHOTOS[tab.id];
  if (own) return own.l ?? own.s;
  const item = tab.items.find((i) => i.image && !i.imageGeneric);
  return item?.imageLarge ?? item?.image ?? lookFor(tab).photo ?? null;
}

function countLabel(tab: TileTab) {
  const n = tab.items.length;
  if (!n) return null;
  const noun = tab.group === 'food' ? (n === 1 ? 'dish' : 'dishes') : n === 1 ? 'drink' : 'drinks';
  return `${n} ${noun}`;
}

export function CategoryTile({ tab, href, line }: { tab: TileTab; href?: string; line?: string }) {
  const photo = categoryPhoto(tab);
  const meta = [countLabel(tab), line ?? lookFor(tab).line].filter(Boolean).join(' · ');
  return (
    <Link href={href ?? `/menu/${tab.id}`} className="lx-card">
      <span className="lx-card__media">
        {photo ? <img src={photo} alt="" loading="lazy" decoding="async" /> : <span className="lx-card__mono" aria-hidden>{tab.name.charAt(0)}</span>}
      </span>
      <span className="lx-card__name">{tab.name}</span>
      {meta && <span className="lx-card__meta">{meta}</span>}
    </Link>
  );
}

export function CategoryGrid({ tabs, specials }: { tabs: TileTab[]; specials?: boolean }) {
  return (
    <div className="lx-cards">
      {specials && <CategoryTile tab={{ id: 'specials', name: "Today's specials", items: [] }} line="What the kitchen is proud of today" />}
      {tabs.map((t) => <CategoryTile key={t.id} tab={t} />)}
    </div>
  );
}
