// The people in the studio for a session, as the network knows them: what they hold, where they
// put their hours, who they are tied to, and how the member is connected to them.
import { bidirectional } from 'graphology-shortest-path/unweighted';
import type { Id } from '../../sim/types.ts';
import type { Engine } from '../engine.ts';
import { connections, type Tie } from '../synergy.ts';
import { memberAgent } from './member.ts';
import { faceOf } from './people.ts';

/** How many of a guest's people are named. The count says how many there are in all. */
const SHOWN = 6;

/** The strongest ties first: people who have done something together, before people who only share a pod. */
const ORDER: Tie[] = [
  'agreed before',
  'worked together',
  'vouched',
  'met at a gathering',
  'introduced',
  'same pod',
];

export function selectGuests(engine: Engine, ids: readonly Id[]) {
  const { world } = engine;
  const me = memberAgent(engine).id;
  const mine = world.people.find((p) => p.id === me)!;
  const graph = connections(world);
  return ids.flatMap((id) => {
    const person = world.people.find((p) => p.id === id);
    if (!person) return [];
    const ties = graph
      .neighbors(id)
      .filter((other) => other !== me)
      .map((other) => ({ id: other, tie: graph.getEdgeAttribute(graph.edge(id, other), 'tie') }))
      .sort((a, b) => ORDER.indexOf(a.tie) - ORDER.indexOf(b.tie));
    const places = world.commitments
      .filter((c) => c.personId === id)
      .map((c) => world.projects.find((p) => p.id === c.projectId)?.name)
      .filter((name): name is string => Boolean(name));
    const path = bidirectional(graph, me, id) ?? [];
    return [
      {
        ...faceOf(engine, id),
        role: person.role,
        pod: world.neighborhoods.find((n) => n.id === person.neighborhoodId)?.name ?? '',
        holds: person.skills,
        places: [...new Set(places)],
        network: {
          size: ties.length,
          people: ties.slice(0, SHOWN).map(({ id: other, tie }) => ({ ...faceOf(engine, other), tie })),
        },
        /** The people between the member and this guest, the member first. Empty when nothing joins them. */
        path: path.map((step) => (step === me ? 'You' : faceOf(engine, step).first)),
        samePod: person.podId === mine.podId,
        met: world.player?.met?.includes(id) ?? false,
      },
    ];
  });
}
