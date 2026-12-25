// The cohort as it lies across the city: twelve pods, what each holds and is asking for, the places
// people keep there, and how strongly one pod is tied to another.
import type { World } from '../../sim/types.ts';
import { canSeePosting } from '../../sim/visibility.ts';
import type { Engine } from '../engine.ts';
import { connections } from '../synergy.ts';
import { memberAgent } from './member.ts';
import { faceOf } from './people.ts';

/** How many of a thing a pod is described by. */
const FEW = 4;

const podOf = (world: World) => new Map(world.people.map((p) => [p.id, p.podId]));

/** How many people of each pair of pods know each other, by something other than where they live. */
function tiesBetween(world: World) {
  const pods = podOf(world);
  const count = new Map<string, number>();
  connections(world).forEachEdge((_edge, _attributes, a, b) => {
    const [from, to] = [pods.get(a)!, pods.get(b)!].sort();
    if (from !== to) count.set(`${from} ${to}`, (count.get(`${from} ${to}`) ?? 0) + 1);
  });
  return [...count]
    .map(([pair, people]) => {
      const [from, to] = pair.split(' ');
      return { from, to, people };
    })
    .sort((a, b) => b.people - a.people || (a.from + a.to < b.from + b.to ? -1 : 1));
}

export function selectNetworks(engine: Engine) {
  const { world } = engine;
  const me = memberAgent(engine).id;
  const mine = world.people.find((p) => p.id === me)!;
  const known = new Set(world.player?.met);
  const graph = connections(world);
  for (const id of graph.neighbors(me))
    if (graph.getEdgeAttribute(graph.edge(me, id), 'tie') !== 'same pod') known.add(id);

  const everywhere = new Map<string, number>();
  for (const person of world.people)
    for (const skill of person.skills) everywhere.set(skill, (everywhere.get(skill) ?? 0) + 1);

  const pods = world.pods.map((pod) => {
    const hood = world.neighborhoods.find((n) => n.id === pod.neighborhoodId)!;
    const people = world.people.filter((p) => p.podId === pod.id);
    const held = new Map<string, number>();
    for (const person of people)
      for (const skill of person.skills) held.set(skill, (held.get(skill) ?? 0) + 1);
    // What a pod is known for is what it holds more of than the rest of the city does.
    const strong = [...held]
      .map(([skill, n]) => ({ skill, n, share: n / everywhere.get(skill)! }))
      .sort((a, b) => b.share * b.n - a.share * a.n || (a.skill < b.skill ? -1 : 1))
      .slice(0, FEW)
      .map(({ skill }) => skill);
    return {
      id: pod.id,
      hood: hood.name,
      character: hood.character,
      meets: pod.meets,
      yours: pod.id === mine.podId,
      steward: pod.stewardId ? faceOf(engine, pod.stewardId) : null,
      people: people.map((p) => ({
        ...faceOf(engine, p.id),
        role: p.role,
        known: known.has(p.id),
        isYou: p.id === me,
      })),
      strong,
      asking: world.postings
        .filter((p) => p.kind === 'need' && p.status === 'open' && p.ownerId !== me)
        .filter((p) => people.some((x) => x.id === p.ownerId) && canSeePosting(world, p, me))
        .slice(0, FEW)
        .map((p) => ({ id: p.id, title: p.title, who: faceOf(engine, p.ownerId) })),
      places: world.projects
        .filter((p) => p.neighborhoodId === hood.id)
        .map((p) => ({ id: p.id, name: p.name })),
    };
  });

  return { pods, ties: tiesBetween(world), people: world.people.length };
}
