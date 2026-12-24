// Double-entry accounts for the two things the network counts as balances:
// simulated dollars and Community Credits. Hours and goods are tracked as flows
// and stock, never converted into either.
//
// Every movement debits one account and credits another, so for each category
// the sum over all accounts is always exactly zero:
//   money:   'ext' (the outside economy) goes negative as money comes in.
//   credits: 'commons' goes negative as credits are issued for work.
// The tests check this invariant every week.

import type { World, Id, AccountCategory, EntryKind, ItemKey, Stock } from './types.ts';

export const EXT = 'ext';
export const COMMONS = 'commons';
export const FUND = 'org-coop-fund';
export const STORE = 'org-cacoon';

const round2 = (x: number) => Math.round(x * 100) / 100;

export function bal(w: World, cat: AccountCategory, id: Id): number {
  return (cat === 'money' ? w.money : w.credits)[id] ?? 0;
}

/** Accounts allowed to go below zero, and how far. */
export function floorOf(w: World, cat: AccountCategory, id: Id, creditLine: number): number {
  if (id === EXT || id === COMMONS) return -Infinity;
  if (cat === 'credits' && w.people.some((p) => p.id === id)) return -creditLine;
  return 0;
}

/** The group an account belongs to in the circulation views. */
export function groupOf(
  w: World,
  id: Id,
  _cat: AccountCategory | 'goods' | 'hours',
  kind?: EntryKind | string,
): string {
  if (id === EXT) {
    if (
      kind === 'upkeep' ||
      kind === 'build-spend' ||
      kind === 'repair' ||
      kind === 'purchase' ||
      kind === 'arrears'
    )
      return 'end:outside';
    if (kind === 'income' || kind === 'rent') return 'src:users';
    if (kind === 'sponsor') return 'src:orgs';
    if (kind === 'bought') return 'src:bought';
    return 'src:pockets';
  }
  if (id === COMMONS) return 'commons';
  if (id === FUND) return 'pool:fund';
  if (id === STORE || id === 'pj-storehouse') return 'pool:store';
  if (id === 'nature') return 'src:grown';
  if (id === 'used') return 'end:used';
  if (id === 'spoiled') return 'end:spoiled';
  const person = w.people.find((p) => p.id === id);
  if (person) return `hood:${person.neighborhoodId}`;
  if (w.projects.some((p) => p.id === id)) return `place:${id}`;
  const org = w.orgs.find((o) => o.id === id);
  if (org) {
    const pj = w.projects.find((p) => p.orgId === org.id && p.stage !== 'complete');
    return pj ? `place:${pj.id}` : 'src:orgs';
  }
  if (id.startsWith('hood:')) return id;
  return 'src:orgs';
}

/** People and the commons appear twice in the circulation views: as a source and as a destination. */
export function endGroup(g: string): string {
  return g.startsWith('hood:') || g === 'commons' ? `end:${g}` : g;
}

export function link(
  w: World,
  cat: AccountCategory | 'goods' | 'hours',
  from: string,
  to: string,
  amount: number,
) {
  if (!(amount > 0) || from === to) return;
  const wk = (w.links[w.week] ??= {});
  const key = `${cat}|${from}|${to}`;
  wk[key] = round2((wk[key] ?? 0) + amount);
}

export interface PostOpts {
  by?: Id;
  memo: string;
  /** Record a journal line (default true). Aggregated issuance records one line per place instead. */
  record?: boolean;
  creditLine?: number;
}

/**
 * Move `amount` from one account to another. Refuses (returns 0) rather than
 * overdraw an account that may not go negative. Returns the amount moved.
 */
export function post(
  w: World,
  cat: AccountCategory,
  from: Id,
  to: Id,
  amount: number,
  kind: EntryKind,
  opts: PostOpts,
): number {
  const amt = round2(amount);
  if (!(amt > 0) || from === to) return 0;
  const book = cat === 'money' ? w.money : w.credits;
  const floor = floorOf(w, cat, from, opts.creditLine ?? 10);
  if ((book[from] ?? 0) - amt < floor - 1e-9) return 0;
  book[from] = round2((book[from] ?? 0) - amt);
  book[to] = round2((book[to] ?? 0) + amt);
  if (opts.record !== false)
    w.journal.push({ week: w.week, cat, from, to, amount: amt, kind, by: opts.by, memo: opts.memo });
  const byPerson = opts.by ? w.people.find((p) => p.id === opts.by) : undefined;
  const fromG = from === EXT && byPerson ? `hood:${byPerson.neighborhoodId}` : groupOf(w, from, cat, kind);
  const toG = groupOf(w, to, cat, kind);
  link(w, cat, fromG, endGroup(toG), amt);
  return amt;
}

export function sumBook(book: Record<Id, number>): number {
  return round2(Object.values(book).reduce((a, b) => a + b, 0));
}

// ---- Goods audit -----------------------------------------------------------

export function goodsCreated(w: World, item: ItemKey, qty: number) {
  if (qty > 0) w.goods.created[item] = round2((w.goods.created[item] ?? 0) + qty);
}
export function goodsDestroyed(w: World, item: ItemKey, qty: number) {
  if (qty > 0) w.goods.destroyed[item] = round2((w.goods.destroyed[item] ?? 0) + qty);
}

export function totalStock(w: World): Stock {
  const out: Stock = {};
  for (const s of Object.values(w.stock))
    for (const [k, q] of Object.entries(s)) out[k as ItemKey] = round2((out[k as ItemKey] ?? 0) + (q ?? 0));
  return out;
}

/** Items committed to building requirements leave stock but are not destroyed until the stage is built; count them. */
export function goodsInRequirements(w: World): Stock {
  const out: Stock = {};
  for (const p of w.projects)
    for (const ph of p.phases) {
      if (ph.status === 'done') continue;
      for (const r of ph.requirements)
        if (r.kind === 'item' && r.item) out[r.item] = round2((out[r.item] ?? 0) + r.committed);
    }
  return out;
}

export function pruneJournal(w: World) {
  const keepFrom = w.week - 13;
  if (w.journal.length && w.journal[0].week < keepFrom)
    w.journal = w.journal.filter((e) => e.week >= keepFrom);
  for (const k of Object.keys(w.links)) if (Number(k) < w.week - 13) delete w.links[Number(k)];
}
