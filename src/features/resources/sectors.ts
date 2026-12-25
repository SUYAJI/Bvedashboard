// The seven sectors of the tree, in the order the engine keeps them, with the colour of each one's
// leaves and the words for the kinds of token that hang there.
import type { Page } from '../../show/live.ts';

export type Resources = Page<'resources'>;
export type Sector = Resources['sectors'][number];
export type Leaf = Sector['leaves'][number];

export const COLOURS: Record<Sector['id'], string> = {
  community: '#a4509b',
  entrepreneurship: '#f2b632',
  agriculture: '#5f8f35',
  education: '#fff1cc',
  health: '#c8432b',
  manufacturing: '#f07a4f',
  technology: '#1f8f8c',
};

export const KINDS: Record<string, string> = {
  product: 'On a shelf',
  service: 'Offered',
  skill: 'Talent',
  time: 'Time',
  gathering: 'Gathering',
};

export interface Held {
  name: string;
  kind: Leaf['kind'];
  leaves: Leaf[];
}

/** Leaves of one name together, the most widely held first, and time after what it is spent on. */
export function together(leaves: readonly Leaf[]): Held[] {
  const groups = new Map<string, Held>();
  for (const leaf of leaves) {
    const key = `${leaf.kind} ${leaf.name}`;
    const group = groups.get(key) ?? { name: leaf.name, kind: leaf.kind, leaves: [] };
    group.leaves.push(leaf);
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) =>
      Number(a.kind === 'time') - Number(b.kind === 'time') ||
      b.leaves.length - a.leaves.length ||
      (a.name < b.name ? -1 : 1),
  );
}
