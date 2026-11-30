/* eslint-disable @next/next/no-img-element */
// Menu categories as big tappable tiles: the main way around the QR menu on a phone.
// Server-rendered, no client JavaScript.
import Link from 'next/link';
import {
  Beef, Beer, Citrus, Coffee, CupSoda, Drumstick, Fish, Flame, GlassWater, Martini, Milk,
  Popcorn, Salad, Sandwich, ShoppingBag, Soup, Star, UtensilsCrossed, Wine,
} from 'lucide-react';
import type { MenuTab } from '@/lib/menu/build';
import { lookFor, type IconName } from '@/lib/menu/look';
import photos from '@/lib/menu/photos.json';

const CAT_PHOTOS = photos.cats as Record<string, { s: string; l: string }>;

const ICONS: Record<IconName, typeof Flame> = {
  flame: Flame, utensils: UtensilsCrossed, sandwich: Sandwich, bag: ShoppingBag, drumstick: Drumstick, beef: Beef,
  fish: Fish, salad: Salad, soup: Soup, popcorn: Popcorn, citrus: Citrus, milk: Milk, coffee: Coffee,
  martini: Martini, glass: GlassWater, wine: Wine, beer: Beer, soda: CupSoda, star: Star,
};

export function CategoryIcon({ tab, size = 18 }: { tab: Pick<MenuTab, 'id' | 'items'>; size?: number }) {
  const Icon = ICONS[lookFor(tab).icon];
  return <Icon size={size} aria-hidden />;
}

type TileTab = Pick<MenuTab, 'id' | 'name' | 'items'>;

export function CategoryTile({ tab, href, count = true }: { tab: TileTab; href?: string; count?: boolean }) {
  const look = lookFor(tab);
  const Icon = ICONS[look.icon];
  return (
    <Link href={href ?? `/menu/${tab.id}`} className="tt-tile" style={{ ['--tint' as string]: look.tint }}>
      {(CAT_PHOTOS[tab.id]?.s ?? look.photo) && <img className="tt-tile__photo" src={CAT_PHOTOS[tab.id]?.s ?? look.photo} alt="" loading="lazy" decoding="async" />}
      <Icon className="tt-tile__icon" size={64} strokeWidth={1.4} aria-hidden />
      <span className="tt-tile__body">
        <strong>{tab.name}</strong>
        <span>{look.line}</span>
        {count && tab.items.length > 0 && <em>{tab.items.length} {tab.items.length === 1 ? 'item' : 'items'}</em>}
      </span>
    </Link>
  );
}

export function CategoryGrid({ tabs, specials }: { tabs: TileTab[]; specials?: boolean }) {
  return (
    <div className="tt-tiles">
      {specials && <CategoryTile tab={{ id: 'specials', name: "Today's specials", items: [] }} count={false} />}
      {tabs.map((t) => <CategoryTile key={t.id} tab={t} />)}
    </div>
  );
}
