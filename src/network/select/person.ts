// One person, as the member may see them: what they hold, what they are offering and asking for,
// where they put their hours, who has vouched for them, and how the member could reach them.
import { bidirectional } from 'graphology-shortest-path/unweighted';
import { bal } from '../../sim/accounts.ts';
import { coworkers, trustOf } from '../../sim/trust.ts';
import type { Id } from '../../sim/types.ts';
import type { Engine, Step } from '../engine.ts';
import { connections, type Tie } from '../synergy.ts';
import { knownOf } from './connections.ts';
import { memberAgent } from './member.ts';
import { faceOf } from './people.ts';
import { inView, postView } from './postings.ts';

/** Credits a member can give someone without asking anything back. */
const GIFTS = [10, 20, 50] as const;
const VOUCHERS = 8;

export function selectPerson(engine: Engine, id: Id) {
  const { world } = engine;
  const person = world.people.find((p) => p.id === id);
  if (!person) return null;
  const me = memberAgent(engine).id;
  const mine = world.people.find((p) => p.id === me)!;
  const isYou = id === me;
  const graph = connections(world);
  const tieOf = (a: Id, b: Id): Tie => graph.getEdgeAttribute(graph.edge(a, b), 'tie');
  const way = isYou ? [] : (bidirectional(graph, me, id) ?? []);
  const samePod = person.podId === mine.podId;
  const met = world.player?.met?.includes(id) ?? false;
  const direct = way.length === 2 ? tieOf(me, id) : null;
  /** They have said hello or done something together. Sharing a pod is not yet that. */
  const known = met || (direct !== null && direct !== 'same pod');

  const trust = trustOf(world, id);
  const vouched = world.vouches.some((v) => v.fromId === me && v.toId === id);
  const beside = coworkers(world, me).includes(id);
  const balance = Math.floor(bal(world, 'credits', me));

  const hello: Step | null = known
    ? null
    : samePod
      ? { type: 'meet', personId: id }
      : way.length === 3
        ? { type: 'meet', personId: id, through: way[1] }
        : null;

  return {
    ...knownOf(engine, person),
    isYou,
    bio: person.bio,
    org: world.orgs.find((o) => o.id === person.orgId)?.name ?? null,
    pod: world.pods.find((p) => p.id === person.podId)?.name ?? '',
    steward: world.pods.some((p) => p.stewardId === id),
    hours: person.hoursPerWeek,
    samePod,
    known,
    /** How the member is joined to them, the member first, with what ties each pair. */
    way: way.map((step, i) => ({
      ...faceOf(engine, step),
      first: step === me ? 'You' : faceOf(engine, step).first,
      tie: i === 0 ? null : tieOf(way[i - 1], step),
    })),
    hello,
    vouch: {
      step: !isYou && beside && !vouched ? ({ type: 'vouch', personId: id } satisfies Step) : null,
      given: vouched,
      people: trust.vouchers.slice(0, VOUCHERS).map((from) => faceOf(engine, from)),
      count: trust.vouchers.length,
    },
    trust: trust.level,
    gifts: GIFTS.map((credits) => ({
      credits,
      step:
        !isYou && credits <= balance
          ? ({ type: 'give-credits', personId: id, credits } satisfies Step)
          : null,
    })),
    posts: world.postings
      .filter((p) => p.ownerId === id && !isYou && inView(world, p, me))
      .map((p) => postView(engine, p, me)),
    places: world.commitments
      .filter((c) => c.personId === id && c.status === 'active' && c.unit === 'hours/week')
      .flatMap((c) => {
        const place = world.projects.find((p) => p.id === c.projectId);
        return place ? [{ id: place.id, name: place.name, hours: c.amount }] : [];
      }),
    trace: `vouch:${id}`,
  };
}
