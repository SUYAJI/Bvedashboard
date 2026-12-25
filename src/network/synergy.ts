// The Synergy Engine. A question travels outward from whoever asks it through the people they are
// connected to, hop by hop, until it reaches someone who holds what is asked for. The asker stakes
// SynergyFuel into a vault. If the pod's Social DNA allows the two to work together, the vault pays
// the answerer and everyone who passed the question along, less for each hop further out. If not,
// or if nobody is found, the stake goes back.
import Graph from 'graphology';
import { bidirectional } from 'graphology-shortest-path/unweighted';
import { trustOf } from '../sim/trust.ts';
import type { Category, Id, World } from '../sim/types.ts';
import { move, type Book } from './fuel.ts';
import { allowed, allowedGoal } from './social-dna.ts';

/** What a question stakes, how far it may travel, and what each member is granted to ask with. */
export const STAKE = 16;
export const MAX_HOPS = 4;
export const GRANT = 48;
export const VAULT = 'vault';
const COHORT_FUEL = 'cohort';

/** How two members know each other. Where they have more than one tie, the first of these is kept. */
export type Tie =
  'agreed before' | 'vouched' | 'worked together' | 'same pod' | 'met at a gathering' | 'introduced';

interface Hop {
  from: Id;
  to: Id;
  tie: Tie;
}

export interface Question {
  id: string;
  asker: Id;
  text: string;
  /** What is asked for: any of these skills answers it. */
  tags: string[];
  category: Category;
  day: number;
  /** The way it went, from the asker to whoever answered. Empty when nobody was found. */
  hops: Hop[];
  answerer?: Id;
  /** The skill the answerer holds that matched. */
  holds?: string;
  /** How many people it reached before it stopped. */
  reached: number;
  /** The goal the Social DNA was asked, and whether it held. */
  rule?: { goal: string; holds: boolean };
  state: 'answered' | 'refused' | 'unanswered' | 'unfunded';
  staked: number;
  paid: Array<{ to: Id; fuel: number }>;
  returned: number;
}

export interface Synergy {
  fuel: Book;
  questions: Question[];
}

/** Everyone starts with the same grant of fuel, owed by the cohort's own account. */
export function openSynergy(world: World): Synergy {
  let fuel: Book = {};
  for (const person of world.people) fuel = move(fuel, COHORT_FUEL, person.id, GRANT);
  return { fuel, questions: [] };
}

/** A member who has joined since is granted the same. */
export function grantNewcomers(world: World, synergy: Synergy): Synergy {
  let { fuel } = synergy;
  for (const person of world.people)
    if (!(person.id in fuel)) fuel = move(fuel, COHORT_FUEL, person.id, GRANT);
  return fuel === synergy.fuel ? synergy : { ...synergy, fuel };
}

/** Who knows whom. Two people are joined once, by the strongest tie they have. */
export function connections(world: World): Graph<object, { tie: Tie }> {
  const graph = new Graph<object, { tie: Tie }>({ type: 'undirected' });
  const people = new Set(world.people.map((p) => p.id));
  for (const person of world.people) graph.addNode(person.id);
  const join = (a: Id, b: Id, tie: Tie) => {
    if (a !== b && people.has(a) && people.has(b) && !graph.hasEdge(a, b)) graph.addEdge(a, b, { tie });
  };
  const among = (ids: Id[], tie: Tie) =>
    ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => join(a, b, tie)));

  for (const a of world.agreements)
    if (a.status !== 'canceled') join(a.providerId, a.receiverId, 'agreed before');
  for (const v of world.vouches) join(v.fromId, v.toId, 'vouched');
  for (const project of world.projects)
    among(
      [...new Set(world.commitments.filter((c) => c.projectId === project.id).map((c) => c.personId))],
      'worked together',
    );
  for (const pod of new Set(world.people.map((p) => p.podId)))
    among(
      world.people.filter((p) => p.podId === pod).map((p) => p.id),
      'same pod',
    );
  for (const event of world.events) if (event.week < world.week) among(event.attendees, 'met at a gathering');
  const { player } = world;
  for (const id of player?.met ?? []) join(player!.personId, id, 'introduced');
  return graph;
}

export interface Asking {
  id: string;
  asker: Id;
  text: string;
  tags: string[];
  category: Category;
  day: number;
}

/** Send one question out and settle its fuel. */
export async function ask(world: World, synergy: Synergy, asking: Asking): Promise<Synergy> {
  const base = { ...asking, hops: [], reached: 0, paid: [], returned: 0, staked: 0 };
  const settle = (fuel: Book, question: Question): Synergy => ({
    fuel,
    questions: [...synergy.questions, question],
  });
  if ((synergy.fuel[asking.asker] ?? 0) < STAKE) return settle(synergy.fuel, { ...base, state: 'unfunded' });

  let fuel = move(synergy.fuel, asking.asker, VAULT, STAKE);
  const refund = (state: Question['state'], more: Partial<Question> = {}) =>
    settle(move(fuel, VAULT, asking.asker, STAKE), {
      ...base,
      ...more,
      state,
      staked: STAKE,
      returned: STAKE,
    });

  // Outward one ring at a time, so the first person found is one of the nearest.
  const graph = connections(world);
  const person = new Map(world.people.map((p) => [p.id, p]));
  const search = (wanted: string[]) => {
    const seen = new Set<Id>([asking.asker]);
    let ring: Id[] = [asking.asker];
    let found: { id: Id; holds: string } | undefined;
    for (let hop = 1; hop <= MAX_HOPS && !found && ring.length; hop++) {
      const next: Id[] = [];
      for (const from of ring)
        for (const to of graph.neighbors(from)) {
          if (seen.has(to)) continue;
          seen.add(to);
          next.push(to);
          const holds = person.get(to)!.skills.find((skill) => wanted.includes(skill));
          if (holds && !found) found = { id: to, holds };
        }
      ring = next;
    }
    return { found, seen };
  };
  // The first tag is the thing itself, the rest are its wider field. Someone who holds the thing
  // itself is looked for first, anywhere in reach, before someone nearer who holds the field.
  const exact = search(asking.tags.slice(0, 1));
  const { found, seen } = exact.found ? exact : search(asking.tags);
  const reached = seen.size - 1;
  if (!found) return refund('unanswered', { reached });

  const path = bidirectional(graph, asking.asker, found.id) ?? [];
  const hops = path.slice(1).map((to, i): Hop => ({
    from: path[i],
    to,
    tie: graph.getEdgeAttribute(graph.edge(path[i], to), 'tie'),
  }));
  const party = (id: Id) => ({ trust: trustOf(world, id).level, pod: person.get(id)?.podId });
  const [giver, receiver] = [party(found.id), party(asking.asker)];
  const rule = {
    goal: allowedGoal(giver, receiver, asking.category),
    holds: await allowed(giver, receiver, asking.category),
  };
  const result = { hops, answerer: found.id, holds: found.holds, reached, rule };
  if (!rule.holds) return refund('refused', result);

  // The answerer takes half. Whoever passed it on shares the rest, halving with each hop out.
  const paid: Question['paid'] = [];
  let left = STAKE;
  const pay = (to: Id, units: number) => {
    if (units < 1) return;
    fuel = move(fuel, VAULT, to, units);
    paid.push({ to, fuel: units });
    left -= units;
  };
  pay(found.id, STAKE / 2);
  path.slice(1, -1).forEach((relay, i) => pay(relay, Math.floor(STAKE / 2 ** (i + 2))));
  fuel = move(fuel, VAULT, asking.asker, left);
  return settle(fuel, { ...base, ...result, state: 'answered', staked: STAKE, paid, returned: left });
}
