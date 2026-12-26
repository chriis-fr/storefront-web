import { describe, expect, it } from 'vitest';
import { canonicalDrink } from '@/lib/menu/drinks';
import { groupSizes, shopPage, splitSizeLabel } from '@/lib/shop';
import type { StorefrontProduct } from '@/lib/types';

const p = (id: string, name: string, price: number, size?: string, over: Partial<StorefrontProduct> = {}): StorefrontProduct => ({
  id, name, price, is_available: true, ...over,
  meta: { groupId: name.split(' (')[0], groupName: name.split(' (')[0], size, categoryId: 'flames', categoryName: '222 Flames', stock: 5 },
});

describe('order online: one product per item', () => {
  const grouped = groupSizes([
    p('b1', 'Beef (Choma 1/2KG)', 800, 'Choma 1/2KG'), p('b2', 'Beef (Choma 1KG)', 1500, 'Choma 1KG'),
    p('b3', 'Beef (Dry Fry 1/2KG)', 700, 'Dry Fry 1/2KG', { is_available: false }),
    p('w', 'Thai Chicken Wrap', 900),
  ]);
  it('shows the item once, priced from its cheapest size that is available', () => {
    expect(grouped.map((g) => [g.name, g.price])).toEqual([['Beef', 800], ['Thai Chicken Wrap', 900]]);
  });
  it('keeps each size as its own till item, so the cart gets the right one', () => {
    expect(grouped[0].sizes?.map((s) => [s.id, s.group, s.label, s.price, s.available])).toEqual([
      ['b1', 'Choma', '½ kg', 800, true], ['b2', 'Choma', '1 kg', 1500, true], ['b3', 'Dry Fry', '½ kg', 700, false],
    ]);
    expect(grouped[1].sizes).toBeUndefined();
  });
  it('is found by a size, and counts items not sizes', () => {
    expect(shopPage(grouped, { q: 'dry fry' }).products.map((x) => x.name)).toEqual(['Beef']);
    expect(shopPage(grouped, {}).total).toBe(2);
  });
  it('reads size labels', () => {
    expect(splitSizeLabel('Wet Fry/Pot Fry 1KG')).toEqual({ group: 'Wet Fry/Pot Fry', label: '1 kg' });
    expect(splitSizeLabel('750 ml')).toEqual({ label: '750 ml' });
  });
});

describe('drink names', () => {
  it.each([["Gordon's 750ml", "Gordon's"], ['GORDONS TOT', "Gordon's"], ["Grant's Tot", "Grant's"], ['Johnnie Walker Double Black 1L', 'Johnnie Walker Double Black'],
    ['DOUBLE BLACK TOT', 'Johnnie Walker Double Black'], ['VAT 69350ML', 'Vat 69'], ['VAT 69 TOT', 'Vat 69']])('%s → %s', (raw, name) => {
    expect(canonicalDrink(raw).name).toBe(name);
  });
  it('keeps the size when Vat 69 is typed without a space', () => expect(canonicalDrink('VAT 69350ML').size.label).toBe('350 ml'));
});
