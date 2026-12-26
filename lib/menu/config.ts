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
export const HIDE_FROM_MENU: RegExp[] = [/\broom\b/i, /cloud office|day pass/i, /corkage|cockage|corckage/i, /\bdisc(ount)?\b\.?/i, /refundable/i, /breakage/i, /\bfee\b/i, /\bvape\b/i, /\bfree\b/i, /happy hour/i, /\b(lighter|cigarettes?|condoms?|carrier bag|khaki bag|container|match ?box|hookah|dunhill|embassy)\b/i];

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

// ─── Sub-headings inside bar tabs ────────────────────────────────────────────
// A hotel-style drinks list: whisky by origin, wine by colour, beer by bottle or can.
// First matching rule wins; a tab without rules has no sub-headings.

type SectionRule = [label: string, match: RegExp];
const SECTIONS: Record<string, SectionRule[]> = {
  whisky: [
    ['Irish', /jameson|tullamore|bushmill|black barrel/i],
    ['American', /jack|jd\b|jim beam|bourbon|gentleman/i],
    ['Scotch', /./],
  ],
  wine: [
    ['Sparkling', /sparkling|mo[eë]t|prosecco|brut|champagne|spumante|moscato d|cava/i],
    ['Rosé', /ros[eé]\b|blush|pink/i],
    ['White', /white|blanc|chardonnay|cardonnay|sauvignon|pinot gri|riesling|trebbiano|trebiano|bianco|chenin|semillon/i],
    ['Red', /./],
  ],
  beer: [
    ['Alcohol-free', /zero|0\.0|non.?alc/i],
    ['Ciders & premixes', /cider|savann|hunters|snapp?\b|\bice\b|gin|\bko\b|guarana|punch|ndimu|gordon/i],
    ['Stouts & malts', /guin+es+|stout|malt/i],
    ['Lagers', /./],
  ],
  'vodka-tequila': [
    ['Tequila', /tequila|patron|don ?julio|cuervo|olmeca|camino|astral/i],
    ['Vodka', /./],
  ],
};

export function sectionFor(tabId: string, name: string): string | undefined {
  return SECTIONS[tabId]?.find(([, re]) => re.test(name))?.[0];
}

export function sectionRank(tabId: string, section: string | undefined): number {
  const i = SECTIONS[tabId]?.findIndex(([label]) => label === section) ?? -1;
  return i < 0 ? 99 : i;
}

// ─── Drinks by name ──────────────────────────────────────────────────────────
// The live Triple Two till has only broad categories (Drinks, Food, Snacks…) and many
// items with none, so a drink that isn't in a detailed bar category is placed by its
// name. First match wins; anything that matches nothing stays off the bar tabs.
const DRINK_TABS_BY_NAME: Array<[tab: string, match: RegExp]> = [
  ['hot-drinks', /\b(hot ?toddy|tea|coffee|latte|cappuccino|espresso|americano|macchiato|hot chocolate|hot milk)\b/i],
  ['cocktails', /cocktail|mocktail|\bdawa\b|mojito|margarita|negroni|daiquiri|daquiri|cosmopolitan|long island|\bmule\b|sangria|spritz|old fashioned|whiske?y sour|\bsour\b|lagoon|bramble|caipi|screwdriver|sunrise|subnrise|sunburn|ranch water|pink ?lady|mikado|gold rush|cuba libre|shades of|[&+] ?tonic|and tonic|pina colada|mimosa|bellini|martini cocktail|espresso martini/i],
  ['shooters', /shooter|jag+er ?bomb|brain damage|\bb-?52\b|kamikaze|tequila slammer/i],
  ['soft-drinks', /\b(drunken ape|handas|pick n peel|perrier|soda|coke|coca|pepsi|fanta|sprite|mirinda|7 ?up|mountain dew|red ?bull|monster|predator|power play|keringet|aquamist|dasani|water|tonic|ginger ale|delmonte|del monte|minute maid|krest|stoney|alvaro|novida|ice tea|iced tea|juice)\b/i],
  ['wine', /wine|champagne|mo[eë]t|veuve|esperance|mucho ?mas|katina|mara (red|white)|pac+he+c+o|fragolino|merlot|shiraz|cabernet|carbenet|sauvignon|chardonnay|cardonnay|pinot|malbec|\bros[eé]\b|prosecco|\bbrut\b|moscato|pinotage|bordeaux|chateau|4th street|four cousins|4 cousins|drosty|cellar cask|frontera|robertson|nederburg|\bkwv\b|jacob'?s? ?creek|trumpeter|opulenza|electio|argento|bianco|nobile|trebbiano|trebiano|allegro|clear waters|durban ?ville|dragon back|birds ?& ?bees|blackbird|hesketh|kadete|vondeling|mandala|vieille|bruce jack|carmela|canti|itinera|vinum|playa del sol|jourbert|joubert|dyukes|cilmor|asconi|bella storia|sweet red|dry red|dry white|sweet white/i],
  ['single-malt', /glenfid+ich|glenfidich|glenlivet|glenmorangie|singleton|macallan|lagavulin|talisker|\boban\b|single malt|dalmore|glengrant|glen grant/i],
  ['whisky', /whisk|johnnie|\bjw\b|black label|red label|blue label|ble label|double black|gold label|green label|chivas|jameson|jack d|\bjd\b|jim beam|famous grouse|grants?\b|balentine|ballantine|j ?& ?b\b|monkey shoulder|tullamore|bushmill|vat ?69|\bvat\b|gentleman jack|black barrel|black and white|black & white|\bkc\b|hunter'?s choice|best whisky|william lawson|dewar|teacher'?s|bond 7/i],
  ['gin', /\bgin\b|gordon|tanq|\btq\b|beefeater|bombay|hendrick|malfy|gilbey|botanist|\bk\.?o\b|chrome|kenya cane citrus|58 orange/i],
  ['vodka-tequila', /vodka|smirnoff(?! ice)|absolut|belvedere|ciroc|grey goose|ketel|tequila|patron|don ?julio|cuervo|olmeca|camino|astral|sierra|1800|casamigos/i],
  ['cognac', /cognac|hennes+e?y|martell?|remy|camus|\bvsop\b|\bvs\b|\bxo\b|richot|viceroy|brandy|grand ?marn|grandmarn|courvoisier/i],
  ['liqueurs', /\brum\b|captain|bacardi|barcadi|malibu|myers|myres|baileys|amarula|sheridan|jag+er(meister)?|campari|martini (rosso|bianco)|drambuie|fernet|archers|zappa|sambuca|southern comfort|liqu|kahlua|cointreau|tia maria|aperol|angostura|kenya cane|caribia|bols/i],
  ['beer', /beer|lager|stout|tusker|tursker|white ?cap|pilsner|guin+es|heineken|corona|desp|windhoek|balozi|summit|savan+ah?|hunters|cider|snapp?\b|black ice|smirnoff ice|s\. ice|manyatta|mura tatu|jumping monk|asante|bucket|kubwa|\bcan\b|budweiser|stella|castle|\b254\b|tusker ndimu|kingfisher/i],
];

/** Bar (or hot-drinks) tab for a till item by its name, for tills without detailed categories. */
export function drinkTabByName(name: string): string | undefined {
  return DRINK_TABS_BY_NAME.find(([, re]) => re.test(name))?.[0];
}

/** Made to order: the till keeps no real stock for these, so 0 there doesn't mean sold out. */
export const MADE_TO_ORDER_TABS = new Set(['cocktails', 'shooters', 'hot-drinks', 'juices', 'smoothies']);
