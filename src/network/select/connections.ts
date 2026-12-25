// The member's network as they stand in it: the people they know, and past each of them the people
// that person could introduce them to.
import type { Id, Person } from '../../sim/types.ts';
import type { Engine, Step } from '../engine.ts';
import { connections, type Question, type Tie } from '../synergy.ts';
import { memberAgent } from './member.ts';
import { faceOf, type Face } from './people.ts';
import { takenUp } from './waiting.ts';

export interface Known extends Face {
  role: Person['role'];
  hood: string;
  holds: string[];
}

/** Someone the member is tied to. */
export interface Near extends Known {
  tie: Tie;
  /** They and the member have said hello, or done something together. */
  met: boolean;
  hello: Step | null;
}

/** Someone a person the member knows could introduce them to. */
export interface Far extends Known {
  /** Who they would come through, and how that person knows them. */
  via: Id;
  tie: Tie;
  hello: Step;
}

/** What came of the newest thing the member asked their network for. */
interface Asked {
  id: string;
  text: string;
  state: Question['state'];
  /** The people it went through, the member first and whoever answered last. */
  way: Id[];
  holds?: string;
  reached: number;
  /** Taking up what it found, while nobody has. */
  agree: Step | null;
}

/** Past each person, how many of the people they know are shown. */
const EACH = 2;
/** The strongest ties make the best introductions. */
const STRENGTH: Tie[] = ['agreed before', 'worked together', 'vouched', 'met at a gathering', 'introduced'];

export const knownOf = (engine: Engine, person: Person): Known => ({
  ...faceOf(engine, person.id),
  role: person.role,
  hood: engine.world.neighborhoods.find((n) => n.id === person.neighborhoodId)?.name ?? '',
  holds: person.skills,
});

export function selectConnections(engine: Engine) {
  const { world, synergy } = engine;
  const me = memberAgent(engine).id;
  const mine = world.people.find((p) => p.id === me)!;
  const person = new Map(world.people.map((p) => [p.id, p]));
  const graph = connections(world);
  const tieOf = (a: Id, b: Id) => graph.getEdgeAttribute(graph.edge(a, b), 'tie');
  const met = new Set(world.player?.met);

  const near = graph
    .neighbors(me)
    .map((id): Near => {
      const them = person.get(id)!;
      const tie = tieOf(me, id);
      const known = met.has(id) || tie !== 'same pod';
      return {
        ...knownOf(engine, them),
        tie,
        met: known,
        hello: known || them.podId !== mine.podId ? null : { type: 'meet', personId: id },
      };
    })
    .sort((a, b) => (a.id < b.id ? -1 : 1));

  // Each person brings the few people they could best introduce, and nobody is brought twice. Skills
  // the member's own pod does not have come first.
  const inPod = new Set(near.flatMap((n) => n.holds));
  const seen = new Set([me, ...near.map((n) => n.id)]);
  const far = near.flatMap((from) =>
    graph
      .neighbors(from.id)
      .filter((id) => !seen.has(id) && tieOf(from.id, id) !== 'same pod')
      .map((id) => ({
        id,
        tie: tieOf(from.id, id),
        news: person.get(id)!.skills.some((skill) => !inPod.has(skill)),
      }))
      .sort(
        (a, b) =>
          Number(b.news) - Number(a.news) ||
          STRENGTH.indexOf(a.tie) - STRENGTH.indexOf(b.tie) ||
          (a.id < b.id ? -1 : 1),
      )
      .slice(0, EACH)
      .map(({ id, tie }): Far => {
        seen.add(id);
        return {
          ...knownOf(engine, person.get(id)!),
          via: from.id,
          tie,
          hello: { type: 'meet', personId: id, through: from.id },
        };
      }),
  );

  // Someone the newest question reached who is not in view yet stands past whoever passed it on.
  const question = synergy.questions.findLast((q) => q.asker === me);
  for (const hop of question?.hops ?? [])
    if (!seen.has(hop.to)) {
      seen.add(hop.to);
      far.push({
        ...knownOf(engine, person.get(hop.to)!),
        via: hop.from,
        tie: hop.tie,
        hello: { type: 'meet', personId: hop.to, through: hop.from },
      });
    }

  const taken = question && takenUp(world, question);
  const asked: Asked | null = question
    ? {
        id: question.id,
        text: question.text,
        state: question.state,
        way: [me, ...question.hops.map((hop) => hop.to)],
        holds: question.holds,
        reached: question.reached,
        agree:
          question.state === 'answered' && !taken ? { type: 'introduce', questionId: question.id } : null,
      }
    : null;

  // What people around the member can do, for a member who is looking for somebody.
  const skills = [...new Set([...near, ...far].flatMap((p) => p.holds))].sort();
  return { you: { ...faceOf(engine, me), name: 'You' }, near, far, asked, skills };
}
