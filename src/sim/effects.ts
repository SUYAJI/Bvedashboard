// Network effects: what running places do to the rest of the city.
// Each effect is derived from current state, so it switches off when its source stops.

import type { World, Id, Person } from './types.ts';
import { A } from './assumptions.ts';
import { hops } from './geo-graph.ts';

export interface Effect {
  id: string;
  sourceId: Id;
  label: string;
  detail: string;
  /** Neighborhoods affected; empty = everywhere. */
  hoods: Id[];
}

const running = (w: World, id: Id) => w.projects.find((p) => p.id === id && p.stage === 'operating');

export function activeEffects(w: World): Effect[] {
  const out: Effect[] = [];
  const tools = running(w, 'pj-lents-tool-library');
  if (tools) {
    const hoods = w.neighborhoods.filter((n) => hops(w, n.id, tools.neighborhoodId) <= 2).map((n) => n.id);
    out.push({
      id: 'tool-boost',
      sourceId: tools.id,
      label: `Building goes ${Math.round(A.toolBoost * 100)}% faster nearby`,
      detail:
        'The tool library lends within two neighborhoods, so building crews stop losing hours finding tools.',
      hoods,
    });
  }
  const care = running(w, 'pj-foster-childcare');
  if (care) {
    const hood = w.neighborhoods.find((n) => n.id === care.neighborhoodId)!;
    out.push({
      id: 'childcare-hours',
      sourceId: care.id,
      label: `Parents nearby gain ${A.childcareHours} hours a week`,
      detail: 'Parents whose children are covered can give a little more time to other projects.',
      hoods: [hood.id, ...hood.adjacent],
    });
  }
  const rides = running(w, 'pj-bridgetown-rides');
  if (rides)
    out.push({
      id: 'rides-reach',
      sourceId: rides.id,
      label: 'Distance matters less',
      detail:
        'With rides on call, projects two neighborhoods away count as nearer when people decide where to help.',
      hoods: [],
    });
  for (const p of w.projects) {
    if (
      p.initiative === 'open-kitchen' &&
      p.stage === 'operating' &&
      (p.output[p.output.length - 1]?.fraction ?? 0) > 0
    ) {
      const hood = w.neighborhoods.find((n) => n.id === p.neighborhoodId)!;
      out.push({
        id: `table-${p.id}`,
        sourceId: p.id,
        label: 'Projects nearby find helpers faster',
        detail:
          'People who eat together sign up together: neighbors near a running Open Kitchen are a quarter more likely to join something.',
        hoods: [hood.id, ...hood.adjacent],
      });
    }
  }
  return out;
}

export function buildSpeed(w: World, neighborhoodId: Id, effects = activeEffects(w)): number {
  return effects.some((e) => e.id === 'tool-boost' && e.hoods.includes(neighborhoodId)) ? 1 + A.toolBoost : 1;
}

export function bonusHours(w: World, person: Person, effects = activeEffects(w)): number {
  const e = effects.find((x) => x.id === 'childcare-hours');
  if (!e || !e.hoods.includes(person.neighborhoodId)) return 0;
  return person.skills.includes('childcare') || person.interests.includes('care') ? A.childcareHours : 0;
}

export function reachBonus(w: World, effects = activeEffects(w)): number {
  return effects.some((e) => e.id === 'rides-reach') ? A.ridesReach : 0;
}

export function tableBonus(w: World, neighborhoodId: Id, effects = activeEffects(w)): number {
  return effects.some((e) => e.id.startsWith('table-') && e.hoods.includes(neighborhoodId)) ? 1.25 : 1;
}
