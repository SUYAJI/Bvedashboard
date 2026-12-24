// The rules of the network. Each holds at the start, and still holds after the member has acted and
// two weeks have passed.
import { beforeAll, describe, expect, it } from 'vitest';
import { totalStock } from '../sim/accounts.ts';
import { PEOPLE } from '../show/people.ts';
import { inceptionText } from './agent.ts';
import { perspectiveOf } from './draft.ts';
import { replay, startEngine, step, type Engine, type Step } from './engine.ts';
import { revisionOf, rootOf, verifyExpression, verifyLink } from './expression.ts';
import { verify } from './keys.ts';
import { canRead, read, visibleTo } from './neighbourhood.ts';
import { agentByDid, agentOf, headOf, headsOf } from './network.ts';
import { tokensIn, treeOf, walletOf, type Dat } from './resource-tree.ts';
import { memberAgent } from './select/member.ts';

const DAYS: Step[] = Array.from({ length: 14 }, () => ({ type: 'next-day' }));
const PRIVATE_NEED: Step[] = [
  { type: 'set-permission', field: 'needs', level: 'me' },
  {
    type: 'post',
    kind: 'need',
    resource: 'skill',
    category: 'care',
    tags: ['childcare'],
    title: 'An afternoon of childcare',
    quantity: 3,
    unit: 'hours',
  },
];
const STEPS = [...PRIVATE_NEED, ...DAYS];

let start: Engine;
let later: Engine;

beforeAll(async () => {
  start = await startEngine();
  later = start;
  for (const next of STEPS) later = await step(later, next);
}, 60_000);

const both = () => [start, later];

describe('an agent', () => {
  it('has an identifier that never changes', () => {
    for (const agent of start.network.agents) {
      const now = agentOf(later.network, agent.id)!;
      expect([now.did, now.joined, now.devices, now.inception]).toEqual([
        agent.did,
        agent.joined,
        agent.devices,
        agent.inception,
      ]);
    }
  });

  it('is the only one with its identifier, and has signed for it', async () => {
    const { agents } = later.network;
    expect(new Set(agents.map((a) => a.did)).size).toBe(agents.length);
    const signed = await Promise.all(
      agents.map((a) => verify(a.did, inceptionText(a), a.inception.signature)),
    );
    expect(signed.every(Boolean)).toBe(true);
  });

  it('exists for every person the screens name', () => {
    for (const [key, person] of Object.entries(PEOPLE)) {
      expect(agentOf(start.network, `p-${key}`), person.name).toMatchObject({
        name: person.name,
        role: person.role,
      });
    }
  });
});

describe('an expression', () => {
  it('is never edited: everything said at the start is still there, word for word', () => {
    const then = start.network.expressions;
    expect(later.network.expressions.slice(0, then.length)).toEqual(then);
    expect(later.network.expressions.length).toBeGreaterThan(then.length);
  });

  it('is superseded by a new revision from the same author, which says so', () => {
    const { expressions } = later.network;
    const byAddress = new Map(expressions.map((e) => [e.address, e]));
    expect(byAddress.size).toBe(expressions.length);
    const revisions = expressions.filter((e) => e.supersedes);
    expect(revisions.length).toBeGreaterThan(100);
    for (const revision of revisions) {
      const previous = byAddress.get(revision.supersedes!)!;
      expect(rootOf(revision.address)).toBe(rootOf(previous.address));
      expect(revisionOf(revision.address)).toBe(revisionOf(previous.address) + 1);
      expect(revision.author).toBe(previous.author);
      expect(revision.at).toBeGreaterThanOrEqual(previous.at);
      expect(revision.data).not.toEqual(previous.data);
    }
  });

  it('carries its author’s signature, which fails if a word of it is changed', async () => {
    const { expressions } = later.network;
    const signed = await Promise.all(expressions.map(verifyExpression));
    expect(signed.every(Boolean)).toBe(true);
    const offer = expressions.find((e) => e.language === 'intent')!;
    expect(await verifyExpression({ ...offer, at: offer.at + 1 })).toBe(false);
    expect(
      await verifyExpression({ ...offer, data: { ...(offer.data as object), name: 'Something else' } }),
    ).toBe(false);
  });

  it('is said on its own day, never ahead of today', () => {
    for (const engine of both()) {
      expect(Math.max(...engine.network.expressions.map((e) => e.at))).toBeLessThanOrEqual(engine.today);
    }
    const days = new Set(later.network.expressions.filter((e) => e.at > start.today).map((e) => e.at));
    expect(days.size).toBeGreaterThan(10);
  });
});

describe('a link', () => {
  it('has both of its ends', () => {
    for (const { network } of both()) {
      const ends = new Set([
        ...network.agents.map((a) => a.did),
        ...network.expressions.map((e) => rootOf(e.address)),
      ]);
      const loose = network.links.filter((link) => !ends.has(link.source) || !ends.has(link.target));
      expect(loose).toEqual([]);
    }
  });

  it('is signed by its author and sits in a space that exists', async () => {
    const { network } = later;
    const spaces = new Set([
      ...network.agents.map((a) => perspectiveOf(a.id)),
      ...network.neighbourhoods.map((n) => n.id),
    ]);
    expect(network.links.filter((link) => !spaces.has(link.space))).toEqual([]);
    const signed = await Promise.all(network.links.map(verifyLink));
    expect(signed.every(Boolean)).toBe(true);
  });

  it('is never removed', () => {
    expect(later.network.links.slice(0, start.network.links.length)).toEqual(start.network.links);
  });
});

describe('a neighbourhood', () => {
  it('can be read by its members and by nobody else', () => {
    const { agents, links, neighbourhoods } = later.network;
    const spaces = [...agents.map((a) => perspectiveOf(a.id)), ...neighbourhoods.map((n) => n.id)];
    let refused = 0;
    for (const reader of agents) {
      for (const space of spaces) {
        const mine = space === perspectiveOf(reader.id);
        const joined = neighbourhoods.some((n) => n.id === space && n.members.includes(reader.did));
        expect(canRead(neighbourhoods, reader, space)).toBe(mine || joined);
        if (mine || joined) continue;
        refused++;
        expect(() => read(links, neighbourhoods, reader, space)).toThrow(/has not joined/);
      }
    }
    expect(refused).toBeGreaterThan(agents.length * agents.length);
  });

  it('shows a member only their own perspective and the neighbourhoods they are in', () => {
    const { agents, links, neighbourhoods } = later.network;
    for (const reader of agents) {
      const seen = visibleTo(links, neighbourhoods, reader);
      expect(seen.every((link) => canRead(neighbourhoods, reader, link.space))).toBe(true);
      expect(seen.length).toBe(links.filter((link) => canRead(neighbourhoods, reader, link.space)).length);
    }
  });

  it('keeps what a member marks private in that member’s perspective alone', () => {
    const { network } = later;
    const me = memberAgent(later);
    const need = network.expressions.find(
      (e) => (e.data as { name?: string }).name === 'An afternoon of childcare',
    )!;
    const held = network.links.filter((link) => link.target === need.address);
    expect(held.map((link) => link.space)).toEqual([perspectiveOf(me.id)]);
    for (const other of network.agents.filter((a) => a.id !== me.id)) {
      const seen = visibleTo(network.links, network.neighbourhoods, other);
      expect(seen.some((link) => link.target === need.address)).toBe(false);
    }
  });

  it('has twelve pods of twelve members, a crew for each place, and one cohort', () => {
    const { neighbourhoods } = start.network;
    const members = (dids: string[]) =>
      dids.filter((did) => agentByDid(start.network, did)!.kind === 'member');
    const pods = neighbourhoods.filter((n) => n.scale === 'pod');
    expect(pods.map((pod) => members(pod.members).length)).toEqual(Array.from({ length: 12 }, () => 12));
    expect(neighbourhoods.filter((n) => n.scale === 'place')).toHaveLength(start.world.projects.length);
    const cohort = neighbourhoods.filter((n) => n.scale === 'cohort');
    expect(cohort).toHaveLength(1);
    expect(members(cohort[0].members)).toHaveLength(144);
  });
});

describe('a token', () => {
  it('has exactly one owner, who signed it', () => {
    for (const { network } of both()) {
      const dats = headsOf<Dat>(network, 'dat');
      expect(dats.length).toBeGreaterThan(800);
      for (const dat of dats) {
        expect(agentByDid(network, dat.data.owner), dat.address).toBeDefined();
        expect(dat.author).toBe(dat.data.owner);
      }
      const live = dats.filter((dat) => !dat.data.spent);
      const held = network.agents.flatMap((agent) => walletOf(dats, agent.did));
      expect(held).toHaveLength(live.length);
      expect(new Set(held.map((dat) => dat.address)).size).toBe(live.length);
    }
  });

  it('sits at one place in the tree, inside a token of the same owner when it is held by one', () => {
    for (const { network } of both()) {
      const dats = headsOf<Dat>(network, 'dat');
      const inTree = tokensIn(treeOf(dats));
      expect(inTree).toHaveLength(dats.filter((dat) => !dat.data.spent).length);
      expect(new Set(inTree.map((dat) => dat.address)).size).toBe(inTree.length);
      const nested = inTree.filter((dat) => dat.data.containedIn);
      expect(nested.length).toBeGreaterThan(50);
      for (const dat of nested) {
        expect(headOf(network, dat.data.containedIn!)!.data).toMatchObject({ owner: dat.data.owner });
      }
    }
  });

  it('accounts for every thing in the world, no more and no less', () => {
    for (const { network, world } of both()) {
      const counted: Record<string, number> = {};
      for (const dat of headsOf<Dat>(network, 'dat')) {
        if (dat.data.kind !== 'product' || dat.data.spent) continue;
        const item = rootOf(dat.address).split('/').pop()!;
        counted[item] = Math.round(((counted[item] ?? 0) + dat.data.quantity!.hasNumericalValue) * 100) / 100;
      }
      const stock = Object.fromEntries(Object.entries(totalStock(world)).filter(([, held]) => held! > 0));
      expect(counted).toEqual(stock);
    }
  });
});

describe('the engine', () => {
  it('gives the same world and the same signatures for the same seed', async () => {
    expect(await startEngine()).toEqual(start);
    expect(start.today).toBe(34);
    expect(start.world.week).toBe(4);
  }, 30_000);

  it('can be rebuilt from its seed and its steps', async () => {
    expect(later.steps).toEqual(STEPS);
    expect(await replay(later.seed, later.steps)).toEqual(later);
  }, 30_000);

  it('moves the world on a week when the days cross into one', () => {
    expect(later.today).toBe(48);
    expect(later.world.week).toBe(6);
  });

  it('leaves everything as it was when the world refuses a step', async () => {
    expect(await step(start, { type: 'give-credits', personId: 'p-imani', credits: 100_000 })).toBe(start);
  });
});
