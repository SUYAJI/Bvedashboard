// What the people around the member are offering and asking for, as far as the member can see.
import type { Engine } from '../engine.ts';
import type { Intent } from '../languages.ts';
import { visibleTo } from '../neighbourhood.ts';
import { agentByDid, headOf } from '../network.ts';
import { memberAgent } from './member.ts';

export interface StreamPost {
  address: string;
  kind: 'offer' | 'request';
  who: { id: string; name: string };
  text: string;
  /** The neighbourhood it reached the member through. */
  where: string;
  day: number;
}

/** Open offers and requests from other people, newest first. */
export function selectStream(engine: Engine, most = 10): StreamPost[] {
  const { network } = engine;
  const me = memberAgent(engine);
  const posts = new Map<string, StreamPost>();
  for (const link of visibleTo(network.links, network.neighbourhoods, me)) {
    if ((link.predicate !== 'offers' && link.predicate !== 'wants') || link.source === me.did) continue;
    const intent = headOf(network, link.target);
    const author = agentByDid(network, link.source);
    const space = network.neighbourhoods.find((n) => n.id === link.space);
    if (!intent || !author || !space || (intent.data as Intent).finished) continue;
    // Shared with the pod and the cohort alike, it is shown as coming from the pod.
    if (posts.has(link.target) && space.scale !== 'pod') continue;
    posts.set(link.target, {
      address: intent.address,
      kind: link.predicate === 'offers' ? 'offer' : 'request',
      who: { id: author.id, name: author.name },
      text: (intent.data as Intent).name,
      where: space.name,
      day: link.at,
    });
  }
  return [...posts.values()].sort((a, b) => b.day - a.day || (a.address < b.address ? -1 : 1)).slice(0, most);
}
