// Which till (Chains POS) categories feed which menu tab.
//
// Food and soft drinks: the printed menu (lib/menu/printed.json) sets the dishes and
// order; `extraFrom` adds till items from those categories that the printed menu
// doesn't list (e.g. black tea, coffee), after the printed ones.
// Bar: the printed menu has no bar drinks, so those tabs are built from the till.
// Till category names are matched case-insensitively. Rename a tab or move a
// category here; nothing else needs to change.

export type MenuGroup = 'food' | 'drinks' | 'bar';

export type TabConfig = {
  /** Till categories this tab's dishes normally sit in (breaks name ties). */
  prefer?: string[];
  /** Till categories whose other items are added after the printed ones. */
  extraFrom?: string[];
};

export const PRINTED_TABS: Record<string, TabConfig> = {
  flames: { prefer: ['FOOD'] },
  mains: { prefer: ['FOOD'] },
  burgers: { prefer: ['FOOD'] },
  takeaways: { prefer: ['FOOD'] },
  comfort: { prefer: ['FOOD'] },
  biting: { prefer: ['FOOD', 'BITING'] },
  seafood: { prefer: ['FOOD'] },
  salads: { prefer: ['FOOD'] },
  soups: { prefer: ['FOOD'] },
  sides: { prefer: ['FOOD'] },
  juices: { prefer: ['FRESH JUICES', 'JUICE'] },
  smoothies: { prefer: ['SMOOTHIES AND MILKSHAKES'] },
  'hot-drinks': { prefer: ['HOT BEVERAGES', 'TEA'], extraFrom: ['HOT BEVERAGES', 'TEA'] },
};

export type BarTab = { id: string; name: string; group: MenuGroup; from: string[]; blurb?: string };

/** Tabs built straight from the till, in this order, after the printed ones. */
export const POS_TABS: BarTab[] = [
  { id: 'cocktails', name: 'Cocktails', group: 'bar', from: ['GIN BASED COCKTAIL', 'COCKTAIL TEQUILA BASED', 'RUM BASED COCKTAIL', 'VODKA BASED COCKTAIL', 'WHISKEY BASED COCKTAILS', 'VALENTINES COCKTAIL'] },
  { id: 'shooters', name: 'Shooters', group: 'bar', from: ['SHOOTERS'] },
  { id: 'whisky', name: 'Whisky', group: 'bar', from: ['WHISKEY', 'WHISKY'] },
  { id: 'single-malt', name: 'Single Malts', group: 'bar', from: ['SINGLE MALT WHISKEY', 'SINGLE MALT WHISKY'] },
  { id: 'gin', name: 'Gin', group: 'bar', from: ['GIN'] },
  { id: 'vodka-tequila', name: 'Vodka & Tequila', group: 'bar', from: ['TEQUILLA / VODKA', 'TEQUILA / VODKA', 'VODKA', 'TEQUILA'] },
  { id: 'cognac', name: 'Cognac & Brandy', group: 'bar', from: ['COGNAC', 'BRANDY'] },
  { id: 'liqueurs', name: 'Rum & Liqueurs', group: 'bar', from: ['CREAM & LIQUEOR', 'CREAM & LIQUEUR', 'RUM'] },
  { id: 'wine', name: 'Wine', group: 'bar', from: ['WINES', 'WINE'] },
  { id: 'beer', name: 'Beer & Cider', group: 'bar', from: ['BEERS', 'CANS', 'BEER', 'CIDER'] },
  { id: 'soft-drinks', name: 'Soft Drinks', group: 'drinks', from: ['SOFT DRINKS', 'JUICE'] },
];

/**
 * Till items that are never menu items, whatever category they were filed under
 * (the till has "ROOM DISCOUNT 4000" under BEERS and "ROOM" under CANS).
 */
export const HIDE_FROM_MENU: RegExp[] = [/\broom\b/i, /corkage|cockage|corckage/i, /\bdisc(ount)?\b\.?/i, /refundable/i, /breakage/i, /\bfee\b/i, /\bvape\b/i];

/**
 * Food the till files under a drinks category ("Chicken Curry" under GIN, "Fish Fillet"
 * under WINES…). Kept out of the bar tabs; fix the category in the POS and remove it here.
 */
export const MISFILED = ['chicken curry', 'fish fillet', 'pilau', 'sauce plate', 'additional honey'];

export const GROUP_LABEL: Record<MenuGroup, string> = { food: 'Food', drinks: 'Juices & Coffee', bar: 'Bar' };

/**
 * A printed dish with no till match: 'hide' shows no price ("Ask us"), so a guest never
 * sees a price the till won't charge. 'printed' falls back to the printed price.
 */
export const UNMATCHED_PRICE: 'hide' | 'printed' = 'hide';
