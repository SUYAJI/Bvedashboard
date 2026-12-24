// Everything the screens show, gathered in one plain record. The screens hold this and nothing
// else of the engine, so the engine itself can load after the first paint.
import { A } from '../../sim/assumptions.ts';
import type { Engine } from '../engine.ts';
import { syncOn, type Neighbourhood } from '../neighbourhood.ts';
import { agentByDid } from '../network.ts';
import { selectBucket } from './bucket.ts';
import { selectIdeas, selectIntroductions, selectWeek } from './blue.ts';
import { selectEcosystem } from './ecosystem.ts';
import { selectGatherings } from './gatherings.ts';
import { memberAgent, selectCycle, selectMember, selectPod } from './member.ts';
import { selectStream } from './stream.ts';
import { selectFits, selectWaiting } from './waiting.ts';

const SCALE: Record<Neighbourhood['scale'], string> = {
  pod: 'Neighborhood pod',
  place: 'Place',
  cohort: 'Community cohort',
};

/** What the screen remembers that the engine does not: suggestions the member passed on. */
export interface Asides {
  passed: readonly string[];
}

/** The shared spaces the member is in, smallest first, with how many copies are in step today. */
function selectSpaces(engine: Engine) {
  const me = memberAgent(engine);
  const order = ['pod', 'place', 'cohort'];
  return engine.network.neighbourhoods
    .filter((n) => n.members.includes(me.did))
    .sort((a, b) => order.indexOf(a.scale) - order.indexOf(b.scale) || (a.name < b.name ? -1 : 1))
    .map((n) => {
      // Places and organizations hold a copy too. The count a member reads is of people.
      const people = n.members.filter((did) => agentByDid(engine.network, did)?.kind === 'member');
      return {
        id: n.id,
        name: n.name,
        scale: SCALE[n.scale],
        ...syncOn({ ...n, members: people }, engine.today),
      };
    });
}

/**
 * What the member has said for themselves, newest first. Answering somebody's post also files a
 * posting in the member's name, as their half of that agreement; that is an answer, not something
 * they said, so it is left out.
 */
function selectSaid(engine: Engine) {
  const { world } = engine;
  const me = memberAgent(engine).id;
  const answers = new Set(
    world.agreements.flatMap((a) => {
      const [offer, need] = [a.offerId, a.needId].map((id) => world.postings.find((p) => p.id === id));
      return offer && need && offer.title === need.title ? [offer.id, need.id] : [];
    }),
  );
  const mine = world.postings
    .filter((p) => p.ownerId === me && p.status !== 'withdrawn' && !answers.has(p.id))
    .reverse();
  return {
    have: mine.find((p) => p.kind === 'offer')?.title,
    want: mine.find((p) => p.kind === 'need')?.title,
    /** What to ask the trace for, about the newest thing they said. */
    trace: mine[0] ? `post:${mine[0].id}` : null,
    /** The newest thing they said that nobody has taken up yet. */
    open: mine.find((p) => p.status === 'open')?.title,
    inCycle: world.player?.inCycle === true,
    /** Keys of what the member has been paid for once: `lesson:` and `answer:` followed by an id. */
    earned: world.player?.earned ?? [],
  };
}

export function selectView(engine: Engine, asides: Asides = { passed: [] }) {
  const me = memberAgent(engine);
  return {
    /** False in a browser without Ed25519, where the same records exist unsigned. */
    signed: me.inception.signature !== '',
    member: selectMember(engine),
    cycle: selectCycle(engine),
    pod: selectPod(engine),
    spaces: selectSpaces(engine),
    languages: new Set(engine.network.expressions.map((e) => e.language)).size,
    said: selectSaid(engine),
    /** What taking part pays, in credits. */
    pays: { lesson: A.lessonCredits, answer: A.answerCredits, hour: A.creditPerHour },
    waiting: selectWaiting(engine, asides.passed),
    fits: selectFits(engine),
    stream: selectStream(engine),
    gatherings: selectGatherings(engine),
    bucket: selectBucket(engine),
    ecosystem: selectEcosystem(engine),
    week: selectWeek(engine),
    introductions: selectIntroductions(engine),
    ideas: selectIdeas(engine),
  };
}

export type View = ReturnType<typeof selectView>;
