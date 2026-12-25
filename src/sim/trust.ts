// Trust: earned by being vouched for and by keeping your word.
// Every rule is listed on the model page.

import type { World, Id, Category } from './types.ts';
import { A } from './assumptions.ts';

export type TrustLevel = 'new' | 'known' | 'trusted' | 'steward';

export const TRUST_LABEL: Record<TrustLevel, string> = {
  new: 'New',
  known: 'Known',
  trusted: 'Trusted',
  steward: 'Steward',
};
export const TRUST_SCORE: Record<TrustLevel, number> = { new: 0, known: 0.34, trusted: 0.67, steward: 1 };

/** How far below zero a member may go, as a multiple of the starting line. Trust widens it. */
export const CREDIT_LINE_FACTOR: Record<TrustLevel, number> = { new: 0.5, known: 1, trusted: 2, steward: 3 };

export interface TrustInfo {
  level: TrustLevel;
  vouchers: Id[];
  completed: number;
  weeksOnProjects: number;
  /** Plain-language next step, or null if steward. */
  next: string | null;
}

export function vouchersOf(w: World, id: Id): Id[] {
  return [...new Set(w.vouches.filter((v) => v.toId === id).map((v) => v.fromId))];
}

export function completedExchanges(w: World, id: Id): number {
  return w.agreements.filter((a) => a.status === 'completed' && (a.providerId === id || a.receiverId === id))
    .length;
}

export function weeksOnProjects(w: World, id: Id): number {
  let best = 0;
  for (const c of w.commitments)
    if (c.personId === id && c.unit === 'hours/week') best = Math.max(best, w.week - c.week);
  return best;
}

export function trustOf(w: World, id: Id): TrustInfo {
  const vouchers = vouchersOf(w, id);
  const completed = completedExchanges(w, id);
  const weeks = weeksOnProjects(w, id);
  let level: TrustLevel = 'new';
  if (vouchers.length >= 6 && completed >= 2) level = 'steward';
  else if (vouchers.length >= 2 && (completed >= 1 || weeks >= 2)) level = 'trusted';
  else if (vouchers.length >= 1 || completed >= 1) level = 'known';
  let next: string | null = null;
  if (level === 'new')
    next =
      'Complete one exchange, or work alongside neighbors on a project for two weeks until someone vouches for you.';
  else if (level === 'known')
    next =
      vouchers.length < 2
        ? `One more vouch from someone else (you have ${vouchers.length}).`
        : 'Complete one exchange, or stay on a project for two weeks.';
  else if (level === 'trusted')
    next =
      vouchers.length < 6
        ? `${6 - vouchers.length} more ${6 - vouchers.length === 1 ? 'vouch' : 'vouches'} and two completed exchanges to become a steward.`
        : `${Math.max(0, 2 - completed)} more completed ${2 - completed === 1 ? 'exchange' : 'exchanges'} to become a steward.`;
  return { level, vouchers, completed, weeksOnProjects: weeks, next };
}

/** The credit limit of a member right now. It follows their trust level. */
export function creditLineOf(w: World, id: Id): number {
  return A.creditLine * CREDIT_LINE_FACTOR[trustOf(w, id).level];
}

const rank = (l: TrustLevel) => ['new', 'known', 'trusted', 'steward'].indexOf(l);

function podOf(w: World, id: Id): Id | undefined {
  return w.people.find((p) => p.id === id)?.podId;
}

/**
 * Whether two parties may exchange in a category. Orgs (projects, the Storehouse) count as trusted.
 * Returns null when allowed, or a plain reason when not.
 */
export function trustGate(w: World, a: Id, b: Id, category: Category): string | null {
  if (category !== 'housing' && category !== 'care' && category !== 'wellness') return null;
  const isOrg = (id: Id) => !w.people.some((p) => p.id === id);
  const la: TrustLevel = isOrg(a) ? 'steward' : trustOf(w, a).level;
  const lb: TrustLevel = isOrg(b) ? 'steward' : trustOf(w, b).level;
  if (category === 'wellness') {
    if (rank(la) >= 1 && rank(lb) >= 1) return null;
    return 'Bodywork needs both people to be at least known.';
  }
  if (rank(la) >= 2 && rank(lb) >= 2) return null;
  const samePod = podOf(w, a) && podOf(w, a) === podOf(w, b);
  if (samePod && rank(la) >= 1 && rank(lb) >= 1) return null;
  return category === 'housing'
    ? 'Housing needs both people to be trusted, or known and in the same pod.'
    : 'Care work needs both people to be trusted, or known and in the same pod.';
}

/** The rule for one thing changing hands. Goods are only handed over, whatever they are for. */
export const postingGate = (
  w: World,
  giver: Id,
  receiver: Id,
  posting: { category: Category; item?: unknown },
): string | null => (posting.item ? null : trustGate(w, giver, receiver, posting.category));

/** Who this person has worked alongside: same requirement or same project for at least one week. */
export function coworkers(w: World, id: Id): Id[] {
  const mine = w.commitments.filter((c) => c.personId === id);
  const out = new Set<Id>();
  for (const c of mine) {
    for (const o of w.commitments)
      if (
        o.projectId === c.projectId &&
        o.personId !== id &&
        o.unit === 'hours/week' &&
        c.unit === 'hours/week'
      )
        out.add(o.personId);
  }
  for (const a of w.agreements)
    if (a.status === 'completed') {
      if (a.providerId === id) out.add(a.receiverId);
      if (a.receiverId === id) out.add(a.providerId);
    }
  return [...out].filter((x) => w.people.some((p) => p.id === x));
}
