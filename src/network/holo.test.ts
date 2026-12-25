import { beforeAll, describe, expect, it } from 'vitest';
import { startEngine, step, type Engine } from './engine.ts';
import { monthIn } from './fixture.ts';
import { totalOf } from './fuel.ts';
import { HOSTS, hostingOf } from './holo.ts';
import { agentOf } from './network.ts';

let start: Engine;
let later: Engine;
beforeAll(async () => {
  start = await startEngine();
  later = await monthIn();
}, 60_000);

describe('hosting', () => {
  it('every neighbourhood is held by a few of its own members', () => {
    const hosting = hostingOf(later.network);
    expect(hosting).toHaveLength(later.network.neighbourhoods.length);
    for (const held of hosting) {
      const members = later.network.neighbourhoods.find((n) => n.id === held.space)!.members;
      expect(held.hosts.length).toBeLessThanOrEqual(HOSTS);
      for (const host of held.hosts) expect(members, held.name).toContain(agentOf(later.network, host)!.did);
      expect(held.perDay).toBeGreaterThanOrEqual(1);
    }
  });

  it('what a neighbourhood holds grows as more is said in it', () => {
    const cohort = (engine: Engine) => hostingOf(engine.network).find((h) => h.name === 'Portland cohort')!;
    expect(cohort(later).bytes).toBeGreaterThan(cohort(start).bytes);
    expect(cohort(start).bytes).toBeGreaterThan(100_000);
  });

  it('nothing is owed before the first day has passed, and then members pay hosts', async () => {
    expect(start.hosting).toEqual({});
    const next = await step(start, { type: 'next-day' });
    expect(Object.keys(next.hosting).length).toBeGreaterThan(10);
    expect(Object.values(next.hosting).some((units) => units > 0)).toBe(true);
    expect(Object.values(next.hosting).some((units) => units < 0)).toBe(true);
  });

  it('HoloFuel is conserved: after a month every account together comes to zero', () => {
    expect(totalOf(later.hosting)).toBe(0);
    for (const account of Object.keys(later.hosting))
      expect(agentOf(later.network, account)?.kind, account).toBe('member');
  });
});
