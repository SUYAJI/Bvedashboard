// How anyone in the world is shown on a screen: a name and the colour of their disc.
import { hash } from '../cycle.ts';
import type { Engine } from '../engine.ts';
import { agentOf } from '../network.ts';

export interface Face {
  id: string;
  name: string;
  /** What a friend would call them. A place or an organization keeps its whole name. */
  first: string;
  /** Hue of their disc, 0 to 360. */
  hue: number;
}

export function faceOf(engine: Engine, id: string): Face {
  const agent = agentOf(engine.network, id);
  const name = agent?.name ?? id;
  return { id, name, first: agent?.kind === 'member' ? name.split(' ')[0] : name, hue: hash(id) % 360 };
}
