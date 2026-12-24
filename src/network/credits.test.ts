import { array, assert, integer, nat, property } from 'fast-check';
import { describe, expect, it } from 'vitest';
import { bal, post } from '../sim/accounts.ts';
import { applyAction } from '../sim/engine.ts';
import { CREDIT_LINE_FACTOR, creditLineOf } from '../sim/trust.ts';
import type { Action, World } from '../sim/types.ts';
import { generateWorld } from '../sim/world/generate.ts';
import { A } from '../sim/assumptions.ts';
import { issued, ledgerTotal, overdrawn, statementOf } from './credits.ts';
import { startEngine } from './engine.ts';

const arrive: Action = {
  type: 'arrive',
  name: 'You',
  neighborhoodId: 'montavilla',
  skills: ['hosting'],
  interests: ['food'],
  schedule: ['weekend'],
  hoursPerWeek: 6,
  budget: 'modest',
  holdings: {},
};

/** Something a member might do in a week, chosen by a number. */
function move(world: World, choice: number): Action {
  const me = world.player!.personId;
  const podMates = world.people.filter((p) => p.podId === 'pod-montavilla' && p.id !== me);
  const place = world.projects[choice % world.projects.length];
  const requirement = [...place.phases.flatMap((phase) => phase.requirements), ...place.operation.crew][0];
  const moves: Action[] = [
    { type: 'advance-week' },
    { type: 'give-credits', personId: podMates[choice % podMates.length].id, credits: 1 + (choice % 60) },
    { type: 'commit', projectId: place.id, requirementId: requirement.id, amount: 1 + (choice % 4) },
    { type: 'vouch', personId: podMates[choice % podMates.length].id },
  ];
  return moves[choice % moves.length];
}

describe('community credits', () => {
  it('always come to zero across the cohort, whatever the seed and whatever the member does', async () => {
    await assert(
      property(integer({ min: 1, max: 1_000_000 }), array(nat(999), { maxLength: 10 }), (seed, choices) => {
        let world = applyAction(generateWorld(seed), arrive);
        for (const choice of choices) {
          world = applyAction(world, move(world, choice));
          world = applyAction(world, { type: 'advance-week' });
          expect(ledgerTotal(world)).toBe(0);
          expect(issued(world)).toBeGreaterThanOrEqual(0);
          const hardFloor = -A.creditLine * CREDIT_LINE_FACTOR.steward;
          expect(Math.min(0, ...world.people.map((p) => bal(world, 'credits', p.id)))).toBeGreaterThanOrEqual(
            hardFloor,
          );
        }
      }),
      { numRuns: 25 },
    );
  }, 120_000);

  it('let a member go below zero only as far as they are trusted', () => {
    const world = generateWorld(2018);
    const lines = new Set(world.people.map((p) => creditLineOf(world, p.id)));
    expect(lines.size).toBeGreaterThan(1);
    const [from, to] = world.people;
    const line = creditLineOf(world, from.id);
    expect(post(world, 'credits', from.id, to.id, line + 1, 'gift', { memo: 'too much' })).toBe(0);
    expect(post(world, 'credits', from.id, to.id, line, 'gift', { memo: 'to the line' })).toBe(line);
    expect(post(world, 'credits', from.id, to.id, 1, 'gift', { memo: 'one more' })).toBe(0);
    expect(statementOf(world, from.id)).toMatchObject({ balance: -line, limit: line });
    expect(overdrawn(world)).toEqual([]);
    expect(ledgerTotal(world)).toBe(0);
  });

  it('pay ten for an hour of work', async () => {
    const { world } = await startEngine();
    const { entries, balance } = statementOf(world, world.player!.personId);
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      const hours = Number(/^(\d+) hours? at /.exec(entry.memo)?.[1]);
      expect(entry.amount).toBe(hours * 10);
    }
    expect(balance).toBe(entries.reduce((sum, entry) => sum + entry.amount, 0));
  }, 30_000);
});
