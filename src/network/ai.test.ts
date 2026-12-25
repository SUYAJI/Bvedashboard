import { beforeAll, describe, expect, it } from 'vitest';
import { BLUE_ROLES, readAs, reachOf, totalsOf } from './ai.ts';
import { COHORT, neighbourhoodOf, perspectiveOf } from './draft.ts';
import type { Engine } from './engine.ts';
import { monthIn } from './fixture.ts';

let engine: Engine;
let me: string;
beforeAll(async () => {
  engine = await monthIn();
  me = engine.world.player!.personId;
}, 60_000);

describe('Blue', () => {
  it('never reads outside its role', () => {
    for (const role of BLUE_ROLES) {
      const reach = reachOf(engine, me, role, COHORT);
      const read = readAs(engine, reach);
      expect(
        read.every((link) => reach.spaces.includes(link.space)),
        role,
      ).toBe(true);
    }
  });

  it('as a Personal AI reads the member’s own perspective and what they have joined, and no one else’s', () => {
    const reach = reachOf(engine, me, 'Personal');
    expect(reach.spaces).toContain(perspectiveOf(me));
    expect(reach.spaces).toContain(COHORT);
    const others = engine.network.links.filter(
      (link) => link.space.startsWith('perspective://') && link.space !== perspectiveOf(me),
    );
    expect(others.length).toBeGreaterThan(1000);
    const read = new Set(readAs(engine, reach));
    expect(others.some((link) => read.has(link))).toBe(false);
    const elsewhere = neighbourhoodOf('pod-kenton');
    expect(engine.network.neighbourhoods.some((n) => n.id === elsewhere)).toBe(true);
    expect(reach.spaces).not.toContain(elsewhere);
  });

  it('as a Community AI reads one neighbourhood, and only one the member is in', () => {
    expect(reachOf(engine, me, 'Community', COHORT).spaces).toEqual([COHORT]);
    expect(reachOf(engine, me, 'Community', neighbourhoodOf('pod-kenton')).spaces).toEqual([]);
    expect(reachOf(engine, me, 'Community').spaces).toEqual([]);
  });

  it('as an Innovator AI reads the places the member works at', () => {
    const { spaces } = reachOf(engine, me, 'Innovator');
    const places = engine.network.neighbourhoods.filter((n) => n.scale === 'place').map((n) => n.id);
    expect(spaces.every((space) => places.includes(space))).toBe(true);
  });

  it('as an Orchestrator AI reads no one’s records, only how much there is', () => {
    const reach = reachOf(engine, me, 'Orchestrator');
    expect(readAs(engine, reach)).toEqual([]);
    expect(totalsOf(engine)).toMatchObject({
      members: 144,
      neighbourhoods: engine.network.neighbourhoods.length,
    });
    expect(Object.values(totalsOf(engine)).every((n) => typeof n === 'number')).toBe(true);
  });
});
