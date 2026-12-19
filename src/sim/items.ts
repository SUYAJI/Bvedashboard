// The things that move through the network. Values are shadow prices used only
// to put time, things and money on one scale; nobody is paid them.

import type { ItemKey, Category, Stock } from './types.ts';

export interface ItemDef {
  key: ItemKey;
  label: string;
  unit: string;
  one: string;
  value: number;
  category: Category;
  /** Used up by operations. */
  consumable: boolean;
  /** Share lost each week while sitting in any stock. */
  perish: number;
}

export const ITEMS: Record<ItemKey, ItemDef> = {
  produce: {
    key: 'produce',
    label: 'Fresh produce',
    unit: 'boxes',
    one: 'box',
    value: 15,
    category: 'food',
    consumable: true,
    perish: 0.25,
  },
  staples: {
    key: 'staples',
    label: 'Dry staples',
    unit: 'sacks',
    one: 'sack',
    value: 20,
    category: 'food',
    consumable: true,
    perish: 0,
  },
  kitchenware: {
    key: 'kitchenware',
    label: 'Pots, pans and knives',
    unit: 'sets',
    one: 'set',
    value: 30,
    category: 'food',
    consumable: false,
    perish: 0,
  },
  tools: {
    key: 'tools',
    label: 'Hand and power tools',
    unit: 'tools',
    one: 'tool',
    value: 40,
    category: 'repair',
    consumable: false,
    perish: 0,
  },
  lumber: {
    key: 'lumber',
    label: 'Lumber',
    unit: 'bundles',
    one: 'bundle',
    value: 35,
    category: 'repair',
    consumable: true,
    perish: 0,
  },
  paint: {
    key: 'paint',
    label: 'Paint',
    unit: 'gallons',
    one: 'gallon',
    value: 30,
    category: 'repair',
    consumable: true,
    perish: 0,
  },
  parts: {
    key: 'parts',
    label: 'Spare parts',
    unit: 'kits',
    one: 'kit',
    value: 12,
    category: 'repair',
    consumable: true,
    perish: 0,
  },
  instruments: {
    key: 'instruments',
    label: 'Instruments',
    unit: 'instruments',
    one: 'instrument',
    value: 120,
    category: 'arts',
    consumable: false,
    perish: 0,
  },
  plants: {
    key: 'plants',
    label: 'Native plant starts',
    unit: 'starts',
    one: 'start',
    value: 4,
    category: 'land',
    consumable: true,
    perish: 0.05,
  },
  supplies: {
    key: 'supplies',
    label: 'Books, toys and art supplies',
    unit: 'boxes',
    one: 'box',
    value: 20,
    category: 'care',
    consumable: true,
    perish: 0,
  },
  furniture: {
    key: 'furniture',
    label: 'Furniture',
    unit: 'pieces',
    one: 'piece',
    value: 80,
    category: 'housing',
    consumable: false,
    perish: 0,
  },
  bedding: {
    key: 'bedding',
    label: 'Beds and bedding',
    unit: 'sets',
    one: 'set',
    value: 90,
    category: 'housing',
    consumable: false,
    perish: 0,
  },
};

export const ITEM_KEYS = Object.keys(ITEMS) as ItemKey[];

export function stockValue(s: Stock | undefined): number {
  if (!s) return 0;
  return Object.entries(s).reduce((sum, [k, q]) => sum + (q ?? 0) * ITEMS[k as ItemKey].value, 0);
}

export function stockCount(s: Stock | undefined): number {
  if (!s) return 0;
  return Object.values(s).reduce((a, b) => a + (b ?? 0), 0);
}

export function fmtItem(item: ItemKey, qty: number): string {
  const d = ITEMS[item];
  return `${qty} ${qty === 1 ? d.one : d.unit}`;
}
