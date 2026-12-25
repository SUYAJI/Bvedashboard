// What the people around the member are offering, asking for and gathering for, as far as the
// member can see, and what the member can do about each.
import { stockOf } from '../../sim/match.ts';
import { trustGate } from '../../sim/trust.ts';
import type { Posting } from '../../sim/types.ts';
import { firstDayOf } from '../cycle.ts';
import { rootFor } from '../draft.ts';
import type { Engine, Step } from '../engine.ts';
import { readAs, reachOf } from '../ai.ts';
import { agentByDid } from '../network.ts';
import { selectGatherings } from './gatherings.ts';
import { memberAgent } from './member.ts';
import { faceOf, type Face } from './people.ts';

export interface StreamPost {
  address: string;
  kind: 'offer' | 'request' | 'event';
  who: Face;
  text: string;
  /** The neighbourhood it reached the member through, or the place an event is held. */
  where: string;
  day: number;
  /** Open to answer, already answered by the member, or met by somebody else. */
  state: 'open' | 'mine' | 'met';
  metBy?: string;
  answer: Step | null;
  /** Why the member cannot answer it, in the engine's own words. */
  blocked?: string;
  /** What to ask the trace for. */
  trace: string;
}

/** A rule of the pod that keeps the member from taking up a post, in the engine's own words. */
const ruleAgainst = (engine: Engine, posting: Posting, me: string) => {
  const [provider, receiver] = posting.kind === 'offer' ? [posting.ownerId, me] : [me, posting.ownerId];
  return trustGate(engine.world, provider, receiver, posting.category) ?? undefined;
};

/** Whether the member has the goods a request asks for. A request for work asks for none. */
const canGive = (engine: Engine, posting: Posting, me: string) =>
  posting.kind !== 'need' ||
  posting.resource !== 'item' ||
  (posting.item !== undefined && stockOf(engine.world, me, posting.item) >= posting.quantity);

/** Offers, requests and gatherings from other people, newest first. */
export function selectStream(engine: Engine, most = 12): StreamPost[] {
  const { network, world, today } = engine;
  const me = memberAgent(engine);
  const postings = new Map(world.postings.map((p) => [rootFor('intent', p.id), p]));
  const posts = new Map<string, StreamPost>();

  // The stream is Blue's reading of what has reached the member, in its Personal role.
  for (const link of readAs(engine, reachOf(engine, me.id, 'Personal'))) {
    if ((link.predicate !== 'offers' && link.predicate !== 'wants') || link.source === me.did) continue;
    const posting = postings.get(link.target);
    const author = agentByDid(network, link.source);
    const space = network.neighbourhoods.find((n) => n.id === link.space);
    if (!posting || !author || !space) continue;
    // Shared with the pod and the cohort alike, it is shown as coming from the pod.
    if (posts.has(link.target) && space.scale !== 'pod') continue;

    const agreement = world.agreements.find(
      (a) => (a.offerId === posting.id || a.needId === posting.id) && a.status !== 'canceled',
    );
    const other =
      agreement && (agreement.providerId === posting.ownerId ? agreement.receiverId : agreement.providerId);
    // Something settled stays in view for the week it was settled in, so the member sees it happen.
    if (posting.status !== 'open' && !(agreement && firstDayOf(agreement.week) + 7 > today - 3)) continue;
    const state = posting.status === 'open' ? 'open' : other === me.id ? 'mine' : 'met';
    // A request for goods the member does not hold is not theirs to answer, so it is left out.
    if (state === 'open' && !canGive(engine, posting, me.id)) continue;
    const blocked = state === 'open' ? ruleAgainst(engine, posting, me.id) : undefined;

    posts.set(link.target, {
      address: link.target,
      kind: posting.kind === 'offer' ? 'offer' : 'request',
      who: faceOf(engine, author.id),
      text: posting.title,
      where: space.name,
      day: link.at,
      state,
      metBy: state === 'met' && other ? faceOf(engine, other).first : undefined,
      answer: state === 'open' && !blocked ? { type: 'answer', postingId: posting.id } : null,
      blocked,
      trace: `post:${posting.id}`,
    });
  }

  const events = selectGatherings(engine)
    .filter((g) => g.day - today <= 7)
    .map((g): StreamPost => ({
      address: `gathering://${g.id}`,
      kind: 'event',
      who: faceOf(engine, world.events.find((e) => e.id === g.id)!.hostId),
      text: `${g.name}, ${g.when.toLowerCase()}`,
      where: g.where,
      day: Math.min(today, firstDayOf(world.week)),
      state: g.mine ? 'mine' : 'open',
      answer: g.join,
      blocked: !g.mine && !g.join ? 'Every place is taken.' : undefined,
      trace: `gathering:${g.id}`,
    }));

  const newest = (a: StreamPost, b: StreamPost) => b.day - a.day || (a.address < b.address ? -1 : 1);
  // When several people ask for the same thing, the newest stands for them.
  const seen = new Set<string>();
  return [...posts.values(), ...events]
    .sort(newest)
    .filter((post) => !seen.has(`${post.kind}/${post.text}`) && seen.add(`${post.kind}/${post.text}`))
    .slice(0, most);
}
