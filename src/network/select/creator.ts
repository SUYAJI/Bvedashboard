// What a thing the member is still typing would become once it is posted: the token it mints, where
// it would be shared, and who it already fits. Nothing is said on the network until they post it.
import { A } from '../../sim/assumptions.ts';
import { applyAction, firstToCome, roomFree } from '../../sim/engine.ts';
import { matchesFor } from '../../sim/match.ts';
import type { EventKind, HostAction, Schedule, Visibility } from '../../sim/types.ts';
import type { Engine, Step } from '../engine.ts';
import { sectorOf } from '../resource-tree.ts';
import { postFrom, subjectOf } from '../say.ts';
import { selectGatherings } from './gatherings.ts';
import { memberAgent } from './member.ts';
import { faceOf, type Face } from './people.ts';
import { selectStream } from './stream.ts';

export interface CreatorDraft {
  kind: 'offer' | 'need' | 'event';
  text: string;
  /** Where and when, for a gathering. */
  spaceId?: string;
  weeks?: number;
  schedule?: Schedule;
}

const REACH: Record<Visibility, string> = {
  me: 'Only you',
  pod: 'Your pod',
  network: 'The whole cohort',
};

/** Fewer letters than this say nothing yet. */
const ENOUGH = 4;

/** The kind of gathering its words describe. */
const GATHERINGS: Array<[EventKind, RegExp]> = [
  ['open-kitchen', /\b(dinner|supper|potluck|meal|cook|soup|brunch|breakfast|lunch)/],
  ['class', /\b(class|lesson|teach|learn|course|how to)/],
  ['work-party', /\b(work party|clean|plant|build|paint|weed|repair|fix)/],
  ['workshop', /\b(workshop|session|training)/],
];
const kindOfGathering = (text: string): EventKind =>
  GATHERINGS.find(([, words]) => words.test(text.toLowerCase()))?.[0] ?? 'gathering';

export interface Fit {
  who: Face;
  line: string;
}

const AROUND = 4;

/** The other half of what the member is about to say, so there is somewhere to begin. */
function around(engine: Engine, kind: CreatorDraft['kind']): Fit[] {
  const { world } = engine;
  if (kind === 'event')
    return selectGatherings(engine)
      .slice(0, AROUND)
      .map((g) => ({
        who: faceOf(engine, world.events.find((e) => e.id === g.id)!.hostId),
        line: `${g.name}, ${g.when.toLowerCase()}`,
      }));
  return selectStream(engine, Infinity)
    .filter((post) => post.kind === (kind === 'offer' ? 'request' : 'offer') && post.answer)
    .slice(0, AROUND)
    .map((post) => ({ who: post.who, line: post.text }));
}

export function selectCreator(engine: Engine, draft: CreatorDraft) {
  const { world } = engine;
  const me = memberAgent(engine).id;
  const mine = world.people.find((p) => p.id === me)!;
  const text = draft.text.trim().replace(/\s+/g, ' ');
  const said = text.length >= ENOUGH;
  const subject = subjectOf(text);
  const share = world.player!.permissions[draft.kind === 'need' ? 'needs' : 'skills'];

  const week = world.week + (draft.weeks ?? 1);
  const schedule = draft.schedule ?? 'weekend';
  const rooms = world.spaces
    .filter((space) => !space.dormant && space.kind !== 'house')
    .map((space) => ({
      id: space.id,
      name: space.name,
      hood: world.neighborhoods.find((n) => n.id === space.neighborhoodId)?.name ?? '',
      capacity: space.capacity,
      near: space.neighborhoodId === mine.neighborhoodId,
      free: roomFree(world, space.id, week, schedule),
    }))
    .sort((a, b) => Number(b.near) - Number(a.near) || (a.name < b.name ? -1 : 1));
  const room = rooms.find((r) => r.id === draft.spaceId) ?? rooms.find((r) => r.free);

  let fits: Fit[] = [];
  let step: Step | null = null;
  if (said && draft.kind === 'event') {
    fits = firstToCome(world, mine, subject.tags, schedule).map((id) => ({
      who: faceOf(engine, id),
      line: 'Would come',
    }));
    if (room?.free)
      step = {
        type: 'host',
        name: text,
        kind: kindOfGathering(text),
        spaceId: room.id,
        week,
        schedule,
        tags: subject.tags,
      } satisfies HostAction;
  } else if (said && draft.kind !== 'event') {
    step = { type: 'say', kind: draft.kind, text };
    // Matched as it would be, on a copy of the world in which it has been said.
    const after = applyAction(world, postFrom(draft.kind, text));
    const posted = after.postings.at(-1)!;
    const matches = matchesFor(after, me);
    fits = (draft.kind === 'offer' ? matches.forMyOffers : matches.forMyNeeds)
      .filter((match) => match.sourceId === posted.id && !match.gate)
      .slice(0, 4)
      .flatMap((match) => {
        const theirs = after.postings.find((p) => p.id === match.targetId);
        return theirs ? [{ who: faceOf(engine, theirs.ownerId), line: theirs.title }] : [];
      });
  }

  return {
    kind: draft.kind,
    text,
    /** What the words were understood as, once they name something the network knows. */
    about: said && subject.known ? subject.tags : [],
    sector: said ? sectorOf(subject.category) : null,
    shared: REACH[draft.kind === 'event' ? 'network' : share],
    /** Credits it would move, for the two hours an offer or a request starts as. */
    credits: draft.kind === 'event' ? 0 : 2 * A.creditPerHour,
    fits,
    /** Until something has been said: what people nearby are after, or have, or are coming to. */
    around: said ? [] : around(engine, draft.kind),
    rooms,
    room: room ?? null,
    step,
    /** What the member has put out already, newest first. */
    yours: [
      ...selectGatherings(engine)
        .filter((g) => world.events.find((e) => e.id === g.id)?.hostId === me)
        .map((g) => ({
          id: g.id,
          kind: 'event' as const,
          title: g.name,
          state: `${g.going} going, ${g.when.toLowerCase()} at ${g.where}`,
          trace: `gathering:${g.id}`,
          undo: null,
        })),
      ...world.postings
        .filter((p) => p.ownerId === me && p.status !== 'withdrawn')
        .reverse()
        .map((p) => {
          const agreement = world.agreements.findLast(
            (a) => (a.offerId === p.id || a.needId === p.id) && a.status !== 'canceled',
          );
          const other =
            agreement && (agreement.providerId === me ? agreement.receiverId : agreement.providerId);
          return {
            id: p.id,
            kind: p.kind,
            title: p.title,
            state: !agreement
              ? 'Open'
              : `${agreement.status === 'completed' ? 'Done' : 'Agreed'} with ${faceOf(engine, other!).first}`,
            trace: `post:${p.id}`,
            undo: p.status === 'open' ? ({ type: 'withdraw-posting', postingId: p.id } satisfies Step) : null,
          };
        }),
    ],
  };
}
