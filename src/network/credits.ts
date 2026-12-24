// Community Credits, read as mutual credit. Nobody creates credits for themselves: every credit one
// account holds is owed by another, the cohort's own account included, so all the balances together
// always come to zero. How far below zero a member may go depends on how far they are trusted.
import { bal, COMMONS, sumBook } from '../sim/accounts.ts';
import { creditLineOf, trustOf, type TrustLevel } from '../sim/trust.ts';
import type { Entry, Id, World } from '../sim/types.ts';

export interface Statement {
  balance: number;
  /** How far below zero this member may go. */
  limit: number;
  trust: TrustLevel;
  /** Their credit entries from the last thirteen weeks, oldest first. */
  entries: Entry[];
}

export function statementOf(world: World, id: Id): Statement {
  return {
    balance: bal(world, 'credits', id),
    limit: creditLineOf(world, id),
    trust: trustOf(world, id).level,
    entries: world.journal.filter((e) => e.cat === 'credits' && (e.from === id || e.to === id)),
  };
}

/** What all the balances come to. Anything but zero means a credit was made or lost. */
export const ledgerTotal = (world: World) => sumBook(world.credits) + 0;

/** Credits the cohort has issued for work and not yet taken back. */
export const issued = (world: World) => -bal(world, 'credits', COMMONS);

/** Members who are further below zero than their limit allows. */
export const overdrawn = (world: World): Id[] =>
  world.people
    .filter((p) => bal(world, 'credits', p.id) < -creditLineOf(world, p.id) - 0.005)
    .map((p) => p.id);
