import { beforeAll, describe, expect, it } from 'vitest';
import { step, type Engine } from './engine.ts';
import { monthIn } from './fixture.ts';
import { rank, sayWhy } from './intelligence.ts';
import { headOf } from './network.ts';
import type { Dat } from './resource-tree.ts';

let engine: Engine;
beforeAll(async () => {
  engine = await step(await monthIn(), { type: 'say', kind: 'offer', text: 'Weekend carpentry' });
}, 60_000);

describe('the Community Intelligence Engine', () => {
  it('every match can state its reasons, strongest first, and they account for its whole score', () => {
    const { ranked } = rank(engine, engine.world.player!.personId);
    expect(ranked.length).toBeGreaterThan(5);
    expect(new Set(ranked.map((r) => r.kind)).size).toBeGreaterThan(1);
    for (const match of ranked) {
      expect(match.reasons.length, match.match.id).toBeGreaterThan(0);
      expect(match.reasons.reduce((sum, r) => sum + r.share, 0)).toBeCloseTo(1, 5);
      expect(match.reasons.map((r) => r.share)).toEqual(
        match.reasons.map((r) => r.share).sort((a, b) => b - a),
      );
      expect(sayWhy(match)).toMatch(/^[A-Z].+\.$/);
      expect(sayWhy(match)).toContain(match.reasons[0].note);
    }
  });

  it('names the tokens a match would draw on, and each one exists and belongs to one of the two', () => {
    const me = engine.world.player!.personId;
    const { ranked } = rank(engine, me);
    expect(ranked.some((r) => r.tokens.length > 0)).toBe(true);
    for (const match of ranked)
      for (const address of match.tokens) {
        const token = headOf(engine.network, address);
        expect(token, address).toBeDefined();
        expect((token!.data as Dat).owner).toBe(token!.author);
        expect(address).toContain(match.kind === 'need' ? 'dat://' : `dat://${me}/`);
      }
  });

  it('ranks nothing for someone who is not in the cohort', () => {
    expect(rank(engine, 'nobody').ranked).toEqual([]);
  });
});
