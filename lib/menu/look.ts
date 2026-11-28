// How each menu category looks on its tile and chip: icon, colour and a teaser line.
// Categories not listed (a new till category) get the default look and a teaser
// made from their first few items.
import type { MenuTab } from './build';

export type IconName =
  | 'flame' | 'utensils' | 'sandwich' | 'bag' | 'drumstick' | 'beef' | 'fish' | 'salad' | 'soup' | 'popcorn'
  | 'citrus' | 'milk' | 'coffee' | 'martini' | 'glass' | 'wine' | 'beer' | 'soda' | 'star';

type Look = { icon: IconName; tint: string; line?: string; photo?: string };

const LOOKS: Record<string, Look> = {
  flames: { icon: 'flame', tint: '#c2410c', line: 'Choma, dry fry, wet fry', photo: '/tt/hero-bar-480.webp' },
  mains: { icon: 'utensils', tint: '#a16207', line: 'Curries, steak & house plates' },
  burgers: { icon: 'sandwich', tint: '#b45309', line: 'Stacked beef & chicken burgers' },
  takeaways: { icon: 'bag', tint: '#92400e', line: 'Pasta, breakfast & to-go plates' },
  comfort: { icon: 'drumstick', tint: '#9a3412', line: 'Wings, wraps & skewers' },
  biting: { icon: 'beef', tint: '#7c2d12', line: 'Bites to share' },
  seafood: { icon: 'fish', tint: '#0e7490', line: 'Tilapia, snapper, fish & chips' },
  salads: { icon: 'salad', tint: '#3f6212', line: 'Fresh and crunchy' },
  soups: { icon: 'soup', tint: '#a16207', line: 'Warm bowls' },
  sides: { icon: 'popcorn', tint: '#854d0e', line: 'Chips, wedges & bhajia' },
  juices: { icon: 'citrus', tint: '#4d7c0f', line: 'Pressed fresh, no shortcuts' },
  smoothies: { icon: 'milk', tint: '#9d174d', line: 'Thick, cold & healthy' },
  'hot-drinks': { icon: 'coffee', tint: '#78350f', line: 'Teas, coffee & lemon water' },
  cocktails: { icon: 'martini', tint: '#7e22ce', line: 'Shaken, stirred, sundowners', photo: '/tt/hero-bar-480.webp' },
  shooters: { icon: 'glass', tint: '#be123c', line: 'One quick round' },
  whisky: { icon: 'glass', tint: '#92400e', line: 'By the tot or the bottle' },
  'single-malt': { icon: 'glass', tint: '#78350f', line: 'For the slow sippers' },
  gin: { icon: 'glass', tint: '#0f766e', line: 'With your favourite tonic' },
  'vodka-tequila': { icon: 'glass', tint: '#1d4ed8', line: 'Shots or long drinks' },
  cognac: { icon: 'glass', tint: '#7c2d12', line: 'After-dinner pours' },
  liqueurs: { icon: 'glass', tint: '#9f1239', line: 'Rum, cream & liqueurs' },
  wine: { icon: 'wine', tint: '#881337', line: 'Red, white & bubbles' },
  beer: { icon: 'beer', tint: '#a16207', line: 'Ice-cold bottles & cans' },
  'soft-drinks': { icon: 'soda', tint: '#0369a1', line: 'Sodas, water & juice' },
  specials: { icon: 'star', tint: '#ca8a04', line: "What's on today" },
};

export function lookFor(tab: Pick<MenuTab, 'id' | 'items'>): Required<Pick<Look, 'icon' | 'tint' | 'line'>> & { photo?: string } {
  const l = LOOKS[tab.id];
  const line = l?.line ?? tab.items.slice(0, 3).map((i) => i.name).join(', ');
  return { icon: l?.icon ?? 'utensils', tint: l?.tint ?? '#57534e', line, photo: l?.photo };
}
