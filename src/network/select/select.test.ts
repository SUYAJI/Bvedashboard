import { beforeAll, describe, expect, it } from 'vitest';
import { monthIn } from '../fixture.ts';
import type { Engine } from '../engine.ts';
import { visibleTo } from '../neighbourhood.ts';
import { rootOf } from '../expression.ts';
import { headsOf } from '../network.ts';
import type { Dat } from '../resource-tree.ts';
import { memberAgent, selectCycle, selectMember, selectPod, selectWallet } from './member.ts';
import { selectStream } from './stream.ts';

let engine: Engine;
beforeAll(async () => {
  engine = await monthIn();
}, 30_000);

describe('what the screens read', () => {
  it('finds the member a month in, with what they have earned', () => {
    expect(selectCycle(engine)).toEqual({ day: 34, length: 90, phase: 'Build' });
    const me = selectMember(engine);
    expect(me).toMatchObject({ name: 'You', role: 'Connector' });
    expect(me.did).toBe(memberAgent(engine).did);
    expect(me.credits).toBeGreaterThan(0);
    expect(me.creditLimit).toBeGreaterThan(0);
    expect(me.links).toBeGreaterThan(5);
  });

  it('puts the member in a pod of twelve with the people the scripts name', () => {
    const pod = selectPod(engine);
    expect(pod.name).toBe('Montavilla pod');
    expect(pod.members).toHaveLength(12);
    const names = pod.members.map((m) => m.name);
    expect(names).toEqual(expect.arrayContaining(['You', 'Imani Okoye', 'Hana Kobayashi', 'Tomás Rivera']));
    expect(pod.sync.peers).toBeLessThanOrEqual(pod.sync.of);
  });

  it('lists the member’s own tokens, and leaves out the hours they have already given', () => {
    const wallet = selectWallet(engine);
    const time = wallet.find((dat) => dat.kind === 'time')!;
    expect(time.quantity).toEqual({ hasNumericalValue: 6, hasUnit: 'hours/week' });
    expect(wallet.filter((dat) => dat.kind === 'skill')).toHaveLength(3);
    const given = headsOf<Dat>(engine.network, 'dat').filter((dat) => dat.data.containedIn === time.address);
    expect(given.map((dat) => dat.data)).toEqual([
      expect.objectContaining({ name: 'Hours for Open Kitchen: Montavilla', spent: true }),
    ]);
    expect(wallet).toHaveLength(4);
    expect(wallet.every((dat) => dat.owner === memberAgent(engine).did)).toBe(true);
  });

  it('shows only open posts from other people that the member is allowed to see, newest first', () => {
    const stream = selectStream(engine, 50);
    expect(stream.length).toBeGreaterThan(5);
    const { links, neighbourhoods } = engine.network;
    const seen = new Set(visibleTo(links, neighbourhoods, memberAgent(engine)).map((link) => link.target));
    for (const post of stream) {
      // A gathering is open to the whole cohort. Everything else has to have reached the member.
      if (post.kind !== 'event') expect(seen.has(rootOf(post.address))).toBe(true);
      expect(post.who.name).not.toBe('You');
    }
    expect(stream.map((post) => post.day)).toEqual(stream.map((post) => post.day).sort((a, b) => b - a));
    expect(new Set(stream.map((post) => rootOf(post.address))).size).toBe(stream.length);
    expect(selectStream(engine, 3)).toEqual(stream.slice(0, 3));
  });
});
