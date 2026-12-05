import { describe, expect, it } from 'vitest';
import pos from './fixtures/tripletwo-pos.json';
import { buildMenu } from '@/lib/menu/build';
import { bestMatch, splitSize, type BoardItem } from '@/lib/menu/match';

const board = pos as BoardItem[];
const menu = buildMenu(board);
const tab = (id: string) => menu.tabs.find((t) => t.id === id)!;
const item = (t: string, id: string) => tab(t).items.find((i) => i.id === id)!;

describe('printed dish → till item', () => {
  it('takes the till price, not the printed one', () => {
    expect(item('takeaways', 'english-breakfast').prices[0].price).toBe(1200); // printed 1000
    expect(item('takeaways', 'honey-mustard-chicken-sandwich').prices[0].price).toBe(800); // printed 1450
  });
  it('finds names the till spells differently', () => {
    expect(bestMatch('Passion Chicken Wings', board).item?.name).toBe('passsion. wings');
    expect(bestMatch('Thai Chicken Wrap', board).item?.name).toBe('thai chicken rap');
    expect(bestMatch('Hydrating Watermelon Refresher', board).item?.name).toBe('Hydrating Water Lemon Refresher');
    expect(bestMatch('Barbecue Bacon Cheese Burger', board).item?.name).toBe('BBQ BACON CHEESE BURGER');
    expect(bestMatch('Prime Burger', board).item?.name).toBe('primo burger');
  });
  it('does not link different dishes that share words', () => {
    expect(bestMatch('Chicken Salad', board).item).toBeNull();
    expect(bestMatch('Chicken Mushroom Soup', board).item).toBeNull();
    expect(bestMatch('Baobab Berry Blast', board).item).toBeNull();
  });
  it('prices each weight and style of the 222 Flames separately', () => {
    const beef = item('flames', 'beef').prices;
    expect(beef.map((p) => p.price)).toEqual([650, 1000, 700, 1400, 800, 1600]);
  });
  it('prefers the till category of the tab when two items share a name', () => {
    expect(item('smoothies', 'berry-oatmeal-milkshake').prices[0].price).toBe(650);
  });
  it('shows no price, never a guess, when the till has no such dish', () => {
    expect(item('salads', 'greek-salad').prices[0].price).toBeNull();
  });
});

describe('bar tabs from the till', () => {
  it('groups tot and bottle sizes into one row', () => {
    expect(splitSize('CAPTAIN GOLD TOTS')).toMatchObject({ base: 'CAPTAIN GOLD', size: { label: 'Tot' } });
    expect(splitSize('BEEFEATERS PINK750ML')).toMatchObject({ base: 'BEEFEATERS PINK', size: { label: '750 ml' } });
    const bacardi = tab('liqueurs').items.find((i) => i.name === 'Bacardi')!;
    expect(bacardi.prices.map((p) => p.label)).toEqual(['Tot', '750 ml', '1 L']);
  });
  it('leaves out rooms, fees and other non-menu till items', () => {
    const all = menu.tabs.flatMap((t) => t.items.map((i) => i.name.toLowerCase()));
    expect(all.some((n) => /\broom\b/.test(n) || n.includes('corkage') || n.includes('vape'))).toBe(false);
  });
});

describe('without a till (demo)', () => {
  it('shows the printed menu and prices', () => {
    const demo = buildMenu(null);
    expect(demo.live).toBe(false);
    expect(demo.tabs.find((t) => t.id === 'takeaways')!.items.find((i) => i.id === 'english-breakfast')!.prices[0].price).toBe(1000);
  });
});

describe('photos', () => {
  it('Triple Two’s own burger photos are used as printed, whole, in the list and enlarged', () => {
    const boss = item('burgers', 'the-boss-burger');
    expect(boss.image).toBe('/tt/menu/item-the-boss-burger-192.webp');
    expect(boss.imageLarge).toBe('/tt/menu/item-the-boss-burger-orig.webp');
    expect(boss.imageOwn).toBe(true);
  });
  it('bar rows get their brand photo from the till name', () => {
    const captain = tab('liqueurs').items.find((i) => i.name === 'Captain Gold')!;
    expect(captain.image).toContain('bar-captain-gold');
    const tusker = tab('beer').items.find((i) => i.name === 'Tusker Lite')!;
    expect(tusker.image).toContain('bar-tusker'); // Lite has no photo of its own: the Tusker one
  });
  it('cocktail photos only in cocktail tabs (Jaggerbomb is a cocktail, Jaggermeister a bottle)', () => {
    expect(tab('shooters').items.find((i) => i.name === 'Jägerbomb')!.image).toContain('bar-c-jagerbomb');
    expect(tab('liqueurs').items.find((i) => i.name === 'Jägermeister')!.image).toContain('bar-jagermeister');
  });
  it('a row with no photo of its own shows its category photo, marked as such', () => {
    const wine = tab('wine').items[0];
    expect(wine.imageGeneric).toBe(true);
    expect(wine.image).toMatch(/cat-wine|style-wine/);
  });
  it('every photo file the menu points at exists', async () => {
    const { existsSync } = await import('node:fs');
    const all = menu.tabs.flatMap((t) => t.items.flatMap((i) => [i.image, i.imageLarge])).filter(Boolean) as string[];
    const missing = [...new Set(all)].filter((src) => src.startsWith('/') && !existsSync(`public${src}`));
    expect(missing).toEqual([]);
  });
});

describe('drinks on a till without detailed categories (the live Triple Two till)', () => {
  it('places each drink by its name', async () => {
    const { drinkTabByName } = await import('@/lib/menu/config');
    const cases: Array<[string, string | undefined]> = [
      ['ABSOLUT 350ML', 'vodka-tequila'], ['4TH STREET RED 750ML', 'wine'], ['58 Gin Tot', 'gin'],
      ['BALOZI LAGER', 'beer'], ['Glenfiddich 12yrs', 'single-malt'], ['JAMESON TOTS', 'whisky'],
      ['Hennessey VS', 'cognac'], ['BAILEYS TOTS', 'liqueurs'], ['Blue Lagoon', 'cocktails'],
      ['Gin and Tonic', 'cocktails'], ['7 UP 500ML PET', 'soft-drinks'], ['Moet & chandon', 'wine'],
      ['HOTTODDY', 'hot-drinks'], ['Chicken Pilau', undefined], ['BIC LIGHTER', undefined],
    ];
    for (const [name, tab] of cases) expect([name, drinkTabByName(name)]).toEqual([name, tab]);
  });
  it('made-to-order drinks are never "sold out" because the till counts no stock for them', () => {
    const live = buildMenu([
      { id: 'a', name: 'Blue Lagoon', price: 700, categoryName: null, stock: 0, online: true },
      { id: 'b', name: 'CIROC 1L', price: 6500, categoryName: 'Drinks', stock: 0, online: true },
      { id: 'c', name: 'TUSKER LAGER', price: 300, categoryName: 'Drinks', stock: 12, online: true },
    ]);
    const names = live.tabs.flatMap((t) => t.items.map((i) => `${t.id}:${i.name}`));
    expect(names).toContain('cocktails:Blue Lagoon');
    expect(names).toContain('beer:Tusker Lager');
    expect(names.some((n) => n.includes('Ciroc'))).toBe(false); // a bottle with none left stays off
  });
});
