// Everything the screens show, gathered in one plain record. The screens hold this and nothing
// else of the engine, so the engine itself can load after the first paint.
import { A } from '../../sim/assumptions.ts';
import { reachOf, ROLE_READS, type Permits } from '../ai.ts';
import type { Engine } from '../engine.ts';
import { balanceOf } from '../fuel.ts';
import { MAX_HOPS } from '../synergy.ts';
import { syncOn, type Neighbourhood } from '../neighbourhood.ts';
import { agentByDid } from '../network.ts';
import { selectBucket } from './bucket.ts';
import { selectIdeas, selectIntroductions, selectWeek } from './blue.ts';
import { selectEcosystem } from './ecosystem.ts';
import { selectGatherings } from './gatherings.ts';
import { selectGuests } from './guests.ts';
import { selectMe } from './me.ts';
import { memberAgent, selectCycle, selectMember, selectPod } from './member.ts';
import { faceOf } from './people.ts';
import { selectPortals } from './portals.ts';
import { selectStream } from './stream.ts';
import { pathOf, selectFits, selectWaiting, takenUp } from './waiting.ts';

/** The people in the studio for the live session, by their id in the world. */
const STUDIO_GUESTS = ['p-mara', 'p-theo'] as const;

const SCALE: Record<Neighbourhood['scale'], string> = {
  pod: 'Neighborhood pod',
  place: 'Place',
  cohort: 'Community cohort',
};

/** What the screen remembers that the engine does not: suggestions the member passed on. */
export interface Asides {
  passed: readonly string[];
  /** What the member lets Blue read. Left out, everything is open. */
  permits?: Permits;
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
    /** What Blue has to say about the newest thing they said or asked, when it is not already waiting. */
    note: noteOn(engine, mine.find((p) => p.status === 'open')?.title),
    /** What to ask the trace for, about that note. */
    noteTrace: noteTrace(engine, mine.find((p) => p.status === 'open')?.id),
    inCycle: world.player?.inCycle === true,
    /** Keys of what the member has been paid for once: `lesson:` and `answer:` followed by an id. */
    earned: world.player?.earned ?? [],
  };
}

/** The member's newest question, while nobody has been introduced for it. */
function openQuestion(engine: Engine) {
  const me = memberAgent(engine).id;
  const question = engine.synergy.questions.findLast((q) => q.asker === me);
  return question && !takenUp(engine.world, question) ? question : undefined;
}

function noteTrace(engine: Engine, open: string | undefined): string | null {
  const question = openQuestion(engine);
  if (question && question.state !== 'answered') return `question:${question.id}`;
  return open ? `post:${open}` : null;
}

/** Blue's word on the member's newest question, or on something they said that nobody has taken up. */
function noteOn(engine: Engine, open: string | undefined): string | null {
  const question = openQuestion(engine);
  const quoted = (text: string) => `“${text.replace(/[.!?]+$/, '')}”`;
  if (question) {
    const asked = `I asked around for ${quoted(question.text)}.`;
    if (question.state === 'refused' && question.answerer) {
      const found = faceOf(engine, question.answerer).first;
      return `${asked} It went ${pathOf(engine, question)}, and ${found} holds ${question.holds}. Your pod’s Social DNA asks for more trust between you first, so nobody was paid and your stake came back.`;
    }
    if (question.state === 'unanswered')
      return `${asked} It reached ${question.reached} people within ${MAX_HOPS} hops and nobody holds it yet. Your stake came back.`;
    if (question.state === 'unfunded')
      return `You do not hold enough SynergyFuel to send ${quoted(question.text)} round. Answering or passing on other people’s questions earns it.`;
    if (question.state === 'answered') return null;
  }
  return open
    ? `You said ${quoted(open)}. It is in your pod’s stream now, and I am watching for someone it fits.`
    : null;
}

export function selectView(engine: Engine, asides: Asides = { passed: [] }) {
  const me = memberAgent(engine);
  const reach = reachOf(engine, me.id, 'Personal');
  return {
    /** False in a browser without Ed25519, where the same records exist unsigned. */
    signed: me.inception.signature !== '',
    member: selectMember(engine),
    /** Nothing has been done in this world yet: the member has only just arrived. */
    fresh: engine.steps.length === 0,
    /** Their Blueprint DNA. */
    me: selectMe(engine),
    cycle: selectCycle(engine),
    pod: selectPod(engine),
    spaces: selectSpaces(engine),
    languages: new Set(engine.network.expressions.map((e) => e.language)).size,
    said: selectSaid(engine),
    /** What taking part pays, in credits. */
    pays: { lesson: A.lessonCredits, answer: A.answerCredits, hour: A.creditPerHour },
    waiting: selectWaiting(engine, asides.passed, asides.permits),
    /** The role Blue works in on the member's own screens, and how much that lets it read. */
    blue: { role: reach.role, reads: ROLE_READS[reach.role], spaces: reach.spaces.length },
    /** The two fuels, which only the trace shows: what the member holds to ask with, and what hosting owes them. */
    fuel: { synergy: balanceOf(engine.synergy.fuel, me.id), hosting: balanceOf(engine.hosting, me.id) },
    fits: selectFits(engine),
    stream: selectStream(engine),
    /** What is behind each of the eight portals. */
    portals: selectPortals(engine),
    gatherings: selectGatherings(engine),
    /** The two people in the studio for the live session. */
    guests: selectGuests(engine, STUDIO_GUESTS),
    bucket: selectBucket(engine),
    ecosystem: selectEcosystem(engine),
    week: selectWeek(engine),
    introductions: selectIntroductions(engine),
    ideas: selectIdeas(engine),
  };
}

export type View = ReturnType<typeof selectView>;
