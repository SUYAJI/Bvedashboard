// What the engine's world says, before anyone has signed it: the records to publish this turn, where
// each is shared, and the links that tie them to their people.
import type { Id, Visibility, World } from '../sim/types.ts';
import type { Language, Predicate } from './expression.ts';

export interface Draft {
  language: Language;
  /** With the language, this makes the expression's address. */
  id: string;
  /** The engine id of the agent who says it. */
  author: Id;
  /** The engine week it belongs to. The cycle gives it a day in that week. Without one, it is said today. */
  week?: number;
  data: object;
  /** The perspectives and neighbourhoods that hold its links. */
  spaces: string[];
  links: Array<[source: string, predicate: Predicate, target: string]>;
}

/** Turns an engine id into a network identifier, when that id belongs to an agent. */
export type DidOf = (id: Id) => string | undefined;

export const COHORT = 'neighbourhood://cohort';
export const perspectiveOf = (agentId: Id) => `perspective://${agentId}`;
export const neighbourhoodOf = (id: Id) => `neighbourhood://${id}`;
export const rootFor = (language: Language, id: string) => `${language}://${id}`;

export interface Quantity {
  hasNumericalValue: number;
  hasUnit: string;
}
export const quantity = (hasNumericalValue: number, hasUnit: string): Quantity => ({
  hasNumericalValue,
  hasUnit,
});

/** The pod an agent belongs to. A place or an organization belongs to the pod where it stands. */
export function podOf(world: World, id: Id): string | undefined {
  const hood =
    world.people.find((p) => p.id === id)?.neighborhoodId ??
    world.projects.find((p) => p.id === id)?.neighborhoodId ??
    world.orgs.find((o) => o.id === id)?.neighborhoodId;
  return hood && neighbourhoodOf(`pod-${hood}`);
}

/** Where something is shared: always with its owner, then as far as its owner allows. */
export function reach(world: World, owner: Id, visibility: Visibility): string[] {
  const pod = podOf(world, owner);
  return [
    perspectiveOf(owner),
    ...(visibility !== 'me' && pod ? [pod] : []),
    ...(visibility === 'network' ? [COHORT] : []),
  ];
}

/** Drops the fields that have no value, so a record reads the same before and after it is saved. */
export const compact = <T extends object>(record: T): T =>
  Object.fromEntries(Object.entries(record).filter(([, value]) => value !== undefined)) as T;
