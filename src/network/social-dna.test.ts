import { array, assert, asyncProperty, constantFrom } from 'fast-check';
import { describe, expect, it } from 'vitest';
import { trustGate } from '../sim/trust.ts';
import type { Category, World } from '../sim/types.ts';
import { FLOW_STEPS, type FlowStep } from './flow.ts';
import { SOCIAL_DNA, allowed, canAdvance, holds, rulesFor, validFlow } from './social-dna.ts';

const LEVELS = ['new', 'known', 'trusted', 'steward'] as const;
const KINDS: Category[] = [
  'food',
  'housing',
  'repair',
  'care',
  'learning',
  'arts',
  'land',
  'tech',
  'mobility',
  'wellness',
  'organizing',
];

describe('the Social DNA', () => {
  it('is a Prolog program that answers questions', async () => {
    expect(SOCIAL_DNA).toContain('next(intent, request).');
    expect(await holds('signal(have)')).toBe(true);
    expect(await holds('signal(shout)')).toBe(false);
  });

  it('accepts the six steps in order', async () => {
    expect(await validFlow(FLOW_STEPS)).toBe(true);
    for (let n = 1; n <= FLOW_STEPS.length; n++) expect(await validFlow(FLOW_STEPS.slice(0, n))).toBe(true);
  });

  it('no step is skipped: a run of steps is accepted only when each follows the one before', async () => {
    await assert(
      asyncProperty(
        array(constantFrom<FlowStep>(...FLOW_STEPS), { minLength: 1, maxLength: 6 }),
        async (steps) => {
          const inOrder = steps.every(
            (step, i) => i === 0 || FLOW_STEPS.indexOf(step) === FLOW_STEPS.indexOf(steps[i - 1]) + 1,
          );
          expect(await validFlow(steps)).toBe(inOrder);
        },
      ),
      { numRuns: 60 },
    );
    expect(await canAdvance('Offer', 'Agreement')).toBe(true);
    expect(await canAdvance('Intent', 'Agreement')).toBe(false);
    expect(await canAdvance('Evidence', 'Task')).toBe(false);
  });

  it('decides who may help whom exactly as the engine does, for every level of trust and kind of help', async () => {
    // A world just big enough for the engine's own rule to read two people's trust and pods.
    const world = (a: (typeof LEVELS)[number], b: (typeof LEVELS)[number], samePod: boolean) => {
      const vouches = (id: string, level: string) =>
        Array.from({ length: { new: 0, known: 1, trusted: 2, steward: 6 }[level]! }, (_, i) => ({
          fromId: `v-${id}-${i}`,
          toId: id,
          week: 0,
          context: 'test',
        }));
      const done = (id: string, level: string) =>
        Array.from({ length: { new: 0, known: 0, trusted: 1, steward: 2 }[level]! }, (_, i) => ({
          id: `ag-${id}-${i}`,
          providerId: id,
          receiverId: `x-${id}`,
          status: 'completed',
        }));
      return {
        people: [
          { id: 'a', podId: 'pod-1' },
          { id: 'b', podId: samePod ? 'pod-1' : 'pod-2' },
        ],
        vouches: [...vouches('a', a), ...vouches('b', b)],
        agreements: [...done('a', a), ...done('b', b)],
        commitments: [],
        week: 4,
      } as unknown as World;
    };
    let checked = 0;
    for (const a of LEVELS)
      for (const b of LEVELS)
        for (const samePod of [true, false])
          for (const kind of KINDS) {
            const engine = trustGate(world(a, b, samePod), 'a', 'b', kind) === null;
            const dna = await allowed(
              { trust: a, pod: 'pod-1' },
              { trust: b, pod: samePod ? 'pod-1' : 'pod-2' },
              kind,
            );
            expect(dna, `${a} to ${b}, ${samePod ? 'same pod' : 'other pod'}, ${kind}`).toBe(engine);
            checked++;
          }
    expect(checked).toBe(352);
  }, 30_000);

  it('can show the lines that decide a kind of help', () => {
    expect(rulesFor('organizing')).toEqual([expect.stringContaining('guarded(Kind)')]);
    expect(rulesFor('wellness')).toEqual([
      'allowed(A, B, _, wellness) :- at_least(A, known), at_least(B, known).',
    ]);
    expect(rulesFor('housing')).toHaveLength(2);
  });
});
