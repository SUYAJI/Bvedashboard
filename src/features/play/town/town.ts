// The arithmetic of Local Economy. Money is followed from hand to hand. At every place a fifth of
// what comes in goes on things nobody here makes, and leaves. The rest is spent wherever the member
// drew that place buying from, split evenly, until less than a dollar is still moving.

/** Of $100 spent at a chain store, what stays in the neighborhood. */
export const CHAIN_STAYS = 14;
export const SPEND = 100;
/** The share of what a place takes in that it spends again nearby, when it has somewhere to. */
const KEPT = 0.8;

export const YOU = 'you';

export interface Line {
  from: string;
  to: string;
}

interface Move extends Line {
  amount: number;
}

export interface Trip {
  /** Everything that changes hands at each turn. */
  turns: Move[][];
  /** All the work paid for, in dollars. */
  total: number;
  /** What each place took in altogether. */
  took: Record<string, number>;
  /** The place most of the money stopped at because it had nowhere here to go, if there was one. */
  stopped: string | null;
}

export function follow(lines: readonly Line[]): Trip {
  const turns: Move[][] = [];
  const took: Record<string, number> = {};
  const stuck: Record<string, number> = {};
  let held: Record<string, number> = { [YOU]: SPEND };
  let total = 0;
  while (Object.values(held).reduce((sum, n) => sum + n, 0) >= 1) {
    const moves: Move[] = [];
    for (const [place, amount] of Object.entries(held)) {
      const next = lines.filter((line) => line.from === place);
      if (next.length === 0) {
        stuck[place] = (stuck[place] ?? 0) + amount;
        continue;
      }
      const spent = (place === YOU ? amount : amount * KEPT) / next.length;
      for (const { from, to } of next) moves.push({ from, to, amount: spent });
    }
    if (moves.length === 0) break;
    held = {};
    for (const { to, amount } of moves) {
      held[to] = (held[to] ?? 0) + amount;
      took[to] = (took[to] ?? 0) + amount;
      total += amount;
    }
    turns.push(moves);
  }
  const [stopped] = Object.entries(stuck).sort((a, b) => b[1] - a[1])[0] ?? [null];
  return { turns, total: Math.round(total), took, stopped };
}

interface Shop {
  id: string;
  name: string;
  /** What it buys from each of the others, in words that follow "buys". */
  buys: Record<string, string>;
}

/** What the member themselves would buy at each place. */
const YOUR_ERRANDS: Record<string, string> = {
  market: 'groceries',
  farm: 'a box of vegetables',
  kitchen: 'Friday dinner',
  repair: 'a bike tune-up',
  homes: 'a desk by the month',
};

/** Three from the first Local Economy game, and two places the pilot already runs. */
export const SHOPS: Shop[] = [
  {
    id: 'market',
    name: 'Maya’s Market',
    buys: {
      farm: 'greens',
      kitchen: 'ready meals',
      repair: 'a fixed freezer',
      homes: 'its storeroom',
    },
  },
  {
    id: 'farm',
    name: 'Jordan’s Farm',
    buys: {
      market: 'seed and gloves',
      kitchen: 'lunch for the crew',
      repair: 'a mended tiller',
      homes: 'rooms for the pickers',
    },
  },
  {
    id: 'kitchen',
    name: 'Open Kitchen',
    buys: {
      market: 'flour and oil',
      farm: 'squash by the crate',
      repair: 'a working mixer',
      homes: 'its dining room',
    },
  },
  {
    id: 'repair',
    name: 'Repair Cafe',
    buys: {
      market: 'coffee',
      farm: 'firewood',
      kitchen: 'staff lunches',
      homes: 'its bench space',
    },
  },
  {
    id: 'homes',
    name: 'Housing Co-op',
    buys: {
      market: 'soap in bulk',
      farm: 'plants for the courtyard',
      kitchen: 'Sunday meals',
      repair: 'boiler repairs',
    },
  },
];

export const shopOf = (id: string) => SHOPS.find((shop) => shop.id === id)!;

/** What one buys from the other. */
export const bought = ({ from, to }: Line): string =>
  from === YOU ? YOUR_ERRANDS[to] : shopOf(from).buys[to];

/** Add a line, or take it back when it is already there. Nobody buys from the member. */
export function redraw(lines: readonly Line[], line: Line): Line[] {
  if (line.to === YOU || line.from === line.to) return [...lines];
  const same = (l: Line) => l.from === line.from && l.to === line.to;
  return lines.some(same) ? lines.filter((l) => !same(l)) : [...lines, line];
}
