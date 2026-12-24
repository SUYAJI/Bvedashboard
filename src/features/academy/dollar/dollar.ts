// The arithmetic behind "Where a dollar goes". Spent at a chain, most of a dollar leaves at once.
// Spent between local places, a share of it is spent again at each stop before it leaves.

/** Of $100 spent at a chain store, what stays in the neighborhood. */
export const CHAIN_STAYS = 14;
/** The share of each local purchase that is spent locally again. */
export const KEPT = 0.8;

/** Running total of local work done as the money passes through `stops` local places. */
export function circulate(amount: number, stops: number, kept: number = KEPT): number[] {
  const totals: number[] = [];
  let spend = amount;
  let total = 0;
  for (let i = 0; i < stops; i++) {
    total += spend;
    totals.push(Math.round(total));
    spend *= kept;
  }
  return totals;
}
