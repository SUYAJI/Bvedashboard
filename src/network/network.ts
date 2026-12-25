// The network: every agent, everything they have said, the links between it all, and the
// neighbourhoods that share them. It grows from the engine's world one turn at a time, and what has
// been said is never changed.
import type { World } from '../sim/types.ts';
import { agentsOf, type Agent } from './agent.ts';
import { dayOf } from './cycle.ts';
import { rootFor, type Draft } from './draft.ts';
import {
  canonical,
  expressionText,
  linkText,
  revisionOf,
  rootOf,
  type Expression,
  type Language,
  type Link,
} from './expression.ts';
import type { Keyring } from './keys.ts';
import { describeWorld } from './languages.ts';
import { neighbourhoodsOf, type Neighbourhood } from './neighbourhood.ts';
import { datDrafts, type Dat } from './resource-tree.ts';

export interface Network {
  agents: Agent[];
  /** In the order they were said. */
  expressions: Expression[];
  links: Link[];
  neighbourhoods: Neighbourhood[];
}

interface Index {
  heads: Map<string, Expression>;
  agentById: Map<string, Agent>;
  agentByDid: Map<string, Agent>;
}

const indexes = new WeakMap<Network, Index>();

function indexOf(network: Network): Index {
  let index = indexes.get(network);
  if (!index) {
    index = {
      heads: new Map(network.expressions.map((e) => [rootOf(e.address), e])),
      agentById: new Map(network.agents.map((a) => [a.id, a])),
      agentByDid: new Map(network.agents.map((a) => [a.did, a])),
    };
    indexes.set(network, index);
  }
  return index;
}

/** The latest revision of what was first said at an address. */
export const headOf = (network: Network, address: string) => indexOf(network).heads.get(rootOf(address));

/** The latest revision of everything said in a language. */
export function headsOf<Data>(network: Network, language: Language): Array<Expression<Data>> {
  return [...indexOf(network).heads.values()].filter((e) => e.language === language) as Array<
    Expression<Data>
  >;
}

export const agentOf = (network: Network, id: string) => indexOf(network).agentById.get(id);
export const agentByDid = (network: Network, did: string) => indexOf(network).agentByDid.get(did);

const linkKey = (link: Pick<Link, 'source' | 'predicate' | 'target'>) =>
  `${link.source} ${link.predicate} ${link.target}`;

/** Tokens that have left the world since they were last said: used up, given away or withdrawn. */
function spentTokens(before: Network, drafts: Draft[]): Draft[] {
  const still = new Set(drafts.filter((d) => d.language === 'dat').map((d) => rootFor('dat', d.id)));
  return headsOf<Dat>(before, 'dat')
    .filter((dat) => !dat.data.spent && !still.has(rootOf(dat.address)))
    .map((dat) => ({
      language: 'dat',
      id: rootOf(dat.address).slice('dat://'.length),
      author: agentByDid(before, dat.author)!.id,
      data: { ...dat.data, spent: true },
      spaces: [],
      links: [],
    }));
}

/** The address of everything a world has to say, said yet or not. */
export function recordsOf(network: Network, world: World): Set<string> {
  const didOf = (id: string) => agentOf(network, id)?.did;
  return new Set(
    [...describeWorld(world, didOf), ...datDrafts(world, didOf)].map((d) => rootFor(d.language, d.id)),
  );
}

/**
 * Bring a network up to date with the world. Anything new is signed and added, and anything that
 * has changed gets a new revision. Nothing said is edited. A copy of a link leaves a shared space
 * only when its owner stops sharing it there.
 */
export async function extend(
  before: Network | null,
  world: World,
  today: number,
  keyring: Keyring,
  /** Records the member has just made by acting. They are said today, whatever day of the week it is. */
  justMade?: (root: string) => boolean,
): Promise<Network> {
  const agents = await agentsOf(world, keyring, before?.agents);
  const dids = new Map(agents.map((a) => [a.id, a.did]));
  const didOf = (id: string) => dids.get(id);
  const drafts = [...describeWorld(world, didOf), ...datDrafts(world, didOf)];
  if (before) drafts.push(...spentTokens(before, drafts));

  // The engine works a week ahead. Each record is said on its own day of that week, not before.
  const dayFor = (draft: Draft) => {
    const root = rootFor(draft.language, draft.id);
    return draft.week === undefined || justMade?.(root) ? today : dayOf(draft.week, root);
  };
  const due = drafts.filter((draft) => dayFor(draft) <= today);

  const heads = new Map(before ? indexOf(before).heads : []);
  const said = await Promise.all(
    due.map(async (draft): Promise<Expression | null> => {
      const root = rootFor(draft.language, draft.id);
      const head = heads.get(root);
      if (head && canonical(head.data) === canonical(draft.data)) return null;
      const saying: Omit<Expression, 'proof'> = {
        address: head ? `${root}#${revisionOf(head.address) + 1}` : root,
        language: draft.language,
        author: didOf(draft.author)!,
        at: head ? today : dayFor(draft),
        data: draft.data,
        ...(head ? { supersedes: head.address } : {}),
      };
      const signature = await keyring.sign(draft.author, expressionText(saying));
      return { ...saying, proof: { key: saying.author, signature } };
    }),
  );
  const fresh = said.filter((e): e is Expression => e !== null);
  for (const e of fresh) heads.set(rootOf(e.address), e);

  // A link is signed once, when its author first makes it. Sharing it somewhere new places a copy.
  const everyone = new Set(dids.values());
  const exists = (end: string) => heads.has(end) || everyone.has(end);
  const placed = new Set((before?.links ?? []).map((link) => `${link.space} ${linkKey(link)}`));
  const signed = new Map((before?.links ?? []).map((link) => [linkKey(link), link]));
  const making = new Map<string, Promise<Omit<Link, 'space'>>>();
  const copies: Array<{ space: string; key: string }> = [];
  for (const draft of due) {
    for (const [source, predicate, target] of draft.links) {
      if (!exists(source) || !exists(target)) continue;
      const key = linkKey({ source, predicate, target });
      if (!signed.has(key) && !making.has(key)) {
        const saying = { source, predicate, target, author: didOf(draft.author)!, at: dayFor(draft) };
        making.set(
          key,
          keyring
            .sign(draft.author, linkText(saying))
            .then((signature) => ({ ...saying, proof: { key: saying.author, signature } })),
        );
      }
      for (const space of draft.spaces) {
        if (placed.has(`${space} ${key}`)) continue;
        placed.add(`${space} ${key}`);
        copies.push({ space, key });
      }
    }
  }
  const made = new Map(await Promise.all([...making].map(async ([key, link]) => [key, await link] as const)));
  const links = copies.map(({ space, key }): Link => ({ ...(signed.get(key) ?? made.get(key)!), space }));

  // Narrowing who something is shared with withdraws its copies from the spaces left out. The
  // link itself, signed by its author, stays in the spaces that still share it.
  const shared = new Map<string, Set<string>>();
  for (const draft of drafts)
    for (const [source, predicate, target] of draft.links) {
      const key = linkKey({ source, predicate, target });
      if (!shared.has(key)) shared.set(key, new Set());
      for (const space of draft.spaces) shared.get(key)!.add(space);
    }
  const kept = (before?.links ?? []).filter((link) => shared.get(linkKey(link))?.has(link.space) ?? true);

  return {
    agents,
    expressions: [...(before?.expressions ?? []), ...fresh],
    links: [...(kept.length === before?.links.length ? before.links : kept), ...links],
    neighbourhoods: neighbourhoodsOf(world, agents, didOf),
  };
}
