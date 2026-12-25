// What the member can do about one offer or request, and what it moves in Community Credits. An hour
// is an hour, whoever gives it.
import { bal } from '../../sim/accounts.ts';
import { A } from '../../sim/assumptions.ts';
import { canPayCredits } from '../../sim/economy.ts';
import { fmtItem } from '../../sim/items.ts';
import { stockOf } from '../../sim/match.ts';
import { creditLineOf, postingGate } from '../../sim/trust.ts';
import type { Id, Posting, World } from '../../sim/types.ts';
import { canSeePosting } from '../../sim/visibility.ts';
import type { Engine, Step } from '../engine.ts';
import { faceOf, type Face } from './people.ts';
import { amount } from './trace.ts';

/** A rule of the pod that keeps the member from taking up a post, in the engine's own words. */
export const ruleAgainst = (engine: Engine, posting: Posting, me: Id) => {
  const [provider, receiver] = posting.kind === 'offer' ? [posting.ownerId, me] : [me, posting.ownerId];
  return postingGate(engine.world, provider, receiver, posting) ?? undefined;
};

/** Whether the member has the goods a request asks for. A request for work asks for none. */
export const canGive = (engine: Engine, posting: Posting, me: Id) =>
  posting.kind !== 'need' ||
  posting.resource !== 'item' ||
  (posting.item !== undefined && stockOf(engine.world, me, posting.item) >= posting.quantity);

const inHours = (posting: Posting) => posting.unit === 'hours' || posting.unit === 'hours/week';

/**
 * Credits for each hour of an offer or a request, 0 for something given, or null for an offer that
 * asks for dollars.
 */
export function creditsEach(world: World, posting: Posting): number | null {
  if (posting.kind === 'offer' && (posting.price ?? 0) > 0 && !posting.acceptsCredits) return null;
  if (!inHours(posting) || posting.resource === 'space') return 0;
  // Someone past their credit line is helped as a gift.
  if (posting.kind === 'need' && !canPayCredits(world, posting.ownerId, posting.quantity)) return 0;
  return A.creditPerHour;
}

/** What the member could still spend: their balance, and the line of trust below it. */
const purseOf = (world: World, me: Id) => Math.floor(bal(world, 'credits', me)) + creditLineOf(world, me);

export interface PostView {
  id: Id;
  kind: Posting['kind'];
  title: string;
  detail: string;
  who: Face;
  hood: string;
  /** What it is about, first the thing itself: an item, or the skills it draws on. */
  about: string[];
  /** "8 hours", "4 items". */
  amount: string;
  /** Hours that can be taken up one at a time, or null when it goes as a whole. */
  hours: number | null;
  /** Credits for each hour, 0 when it is given, null when it asks for dollars. */
  each: number | null;
  state: 'open' | 'mine' | 'closed';
  /** The member took it up and it has happened. */
  done: boolean;
  /** Taking it up. For hours, how many is the member's to say. */
  answer: Extract<Step, { type: 'answer' }> | null;
  blocked?: string;
  /** What to ask the trace for. */
  trace: string;
}

/** What the member and the owner of a post agreed about it, while that is still fresh. */
const settledWith = (world: World, posting: Posting, me: Id) =>
  world.agreements.findLast(
    (a) =>
      a.status !== 'canceled' &&
      a.week >= world.week - 1 &&
      (a.offerId === posting.id || a.needId === posting.id) &&
      (a.providerId === me || a.receiverId === me),
  );

/** Whether the member should see a post: it is open and has reached them, or they have just taken it up. */
export const inView = (world: World, posting: Posting, me: Id) =>
  posting.ownerId === me || posting.status !== 'open'
    ? settledWith(world, posting, me) !== undefined
    : canSeePosting(world, posting, me);

export function postView(engine: Engine, posting: Posting, me: Id): PostView {
  const { world } = engine;
  const settled = settledWith(world, posting, me);
  const mine = posting.ownerId === me || settled !== undefined;
  const open = posting.status === 'open' && posting.ownerId !== me;
  const each = creditsEach(world, posting);
  const blocked = !open
    ? undefined
    : !canGive(engine, posting, me)
      ? 'You would need to hold what they are asking for.'
      : posting.kind === 'offer' && each && purseOf(world, me) < each
        ? 'You have reached your credit line. Giving an hour somewhere brings it back.'
        : ruleAgainst(engine, posting, me);
  return {
    id: posting.id,
    kind: posting.kind,
    title: posting.title,
    detail: posting.detail,
    who: faceOf(engine, posting.ownerId),
    hood: world.neighborhoods.find((n) => n.id === posting.neighborhoodId)?.name ?? '',
    about: [...(posting.item ? [posting.item] : []), ...posting.tags],
    amount: posting.item ? fmtItem(posting.item, posting.quantity) : amount(posting.quantity, posting.unit),
    hours: inHours(posting) && posting.resource !== 'space' ? posting.quantity : null,
    each,
    state: mine ? 'mine' : open ? 'open' : 'closed',
    done: settled?.status === 'completed',
    answer: open && !blocked ? { type: 'answer', postingId: posting.id } : null,
    blocked,
    trace: `post:${posting.id}`,
  };
}
