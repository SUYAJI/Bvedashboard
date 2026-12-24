// Neighbourhoods: perspectives that are shared. A pod, a place's crew and the whole cohort each hold
// one, every member keeps a copy, and nobody outside can read it.
import type { World } from '../sim/types.ts';
import { hash } from './cycle.ts';
import { COHORT, neighbourhoodOf, perspectiveOf, type DidOf } from './draft.ts';
import type { Agent } from './agent.ts';
import type { Link } from './expression.ts';

type Scale = 'pod' | 'place' | 'cohort';

export interface Neighbourhood {
  id: string;
  name: string;
  scale: Scale;
  /** The identifiers of everyone who has joined. */
  members: string[];
}

export function neighbourhoodsOf(world: World, agents: Agent[], didOf: DidOf): Neighbourhood[] {
  const dids = (ids: Array<string | undefined>) => [
    ...new Set(ids.map((id) => id && didOf(id)).filter((did): did is string => Boolean(did))),
  ];
  const pods = world.pods.map((pod): Neighbourhood => {
    const here = (x: { id: string; neighborhoodId: string }) => x.neighborhoodId === pod.neighborhoodId;
    return {
      id: neighbourhoodOf(pod.id),
      name: pod.name,
      scale: 'pod',
      members: dids([
        ...pod.memberIds,
        ...world.orgs.filter(here).map((o) => o.id),
        ...world.projects.filter(here).map((p) => p.id),
      ]),
    };
  });
  const places = world.projects.map((place): Neighbourhood => ({
    id: neighbourhoodOf(place.id),
    name: place.name,
    scale: 'place',
    members: dids([
      place.id,
      place.orgId,
      ...world.commitments
        .filter((c) => c.projectId === place.id && c.status === 'active')
        .map((c) => c.personId),
      ...place.residents.filter((r) => r.until === undefined).map((r) => r.personId),
    ]),
  }));
  const cohort: Neighbourhood = {
    id: COHORT,
    name: 'Portland cohort',
    scale: 'cohort',
    members: agents.map((a) => a.did),
  };
  return [...pods, ...places, cohort];
}

/** Whether an agent may read a space: their own perspective, or a neighbourhood they have joined. */
export function canRead(neighbourhoods: Neighbourhood[], reader: Agent, space: string): boolean {
  if (space === perspectiveOf(reader.id)) return true;
  return neighbourhoods.some((n) => n.id === space && n.members.includes(reader.did));
}

/** The links of one space, for a reader who is allowed them. Anyone else is refused. */
export function read(links: Link[], neighbourhoods: Neighbourhood[], reader: Agent, space: string): Link[] {
  if (!canRead(neighbourhoods, reader, space)) throw new Error(`${reader.name} has not joined ${space}`);
  return links.filter((link) => link.space === space);
}

/** Everything an agent can see: their own perspective and every neighbourhood they are in. */
export function visibleTo(links: Link[], neighbourhoods: Neighbourhood[], reader: Agent): Link[] {
  const open = new Set([
    perspectiveOf(reader.id),
    ...neighbourhoods.filter((n) => n.members.includes(reader.did)).map((n) => n.id),
  ]);
  return links.filter((link) => open.has(link.space));
}

/** How many members' copies are up to date on a day. Modelled: every copy lives in this one browser. */
export function syncOn(neighbourhood: Neighbourhood, day: number): { peers: number; of: number } {
  const of = neighbourhood.members.length;
  const away = of > 2 ? hash(`${neighbourhood.id}/${day}`) % Math.max(2, Math.ceil(of / 6)) : 0;
  return { peers: of - away, of };
}
