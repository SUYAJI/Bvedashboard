import { array, assert, asyncProperty, constantFrom, nat } from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { startEngine, step, type Engine } from './engine.ts';
import { monthIn } from './fixture.ts';
import { balanceOf, totalOf } from './fuel.ts';
import { GRANT, MAX_HOPS, STAKE, VAULT, ask, connections, type Question } from './synergy.ts';

let start: Engine;
let later: Engine;
beforeAll(async () => {
  start = await startEngine();
  later = await monthIn();
}, 60_000);

const me = (engine: Engine) => engine.world.player!.personId;
const last = (engine: Engine) => engine.synergy.questions.at(-1)!;
const asking = (engine: Engine, text: string) => step(engine, { type: 'ask', text });

function sound(engine: Engine, q: Question) {
  const graph = connections(engine.world);
  expect(q.paid.reduce((sum, p) => sum + p.fuel, 0) + q.returned, q.id).toBe(q.staked);
  expect(q.hops.length, q.id).toBeLessThanOrEqual(MAX_HOPS);
  q.hops.forEach((hop, i) => {
    expect(hop.from, q.id).toBe(i === 0 ? q.asker : q.hops[i - 1].to);
    expect(graph.hasEdge(hop.from, hop.to), `${q.id}: ${hop.from} knows ${hop.to}`).toBe(true);
  });
  if (q.answerer) {
    expect(q.hops.at(-1)!.to).toBe(q.answerer);
    expect(engine.world.people.find((p) => p.id === q.answerer)!.skills).toContain(q.holds);
    expect(q.tags).toContain(q.holds);
  }
}

describe('a question sent through the cohort', () => {
  it('starts everyone with the same fuel, owed by the cohort, and the book comes to zero', () => {
    expect(totalOf(start.synergy.fuel)).toBe(0);
    expect(balanceOf(start.synergy.fuel, me(start))).toBe(GRANT);
    expect(balanceOf(start.synergy.fuel, VAULT)).toBe(0);
  });

  it('travels hop by hop between people who know each other, to someone who holds what was asked for', async () => {
    const asked = await asking(start, 'Someone who can translate Spanish');
    const q = last(asked);
    expect(q).toMatchObject({ asker: me(asked), state: 'answered', holds: 'translation', staked: STAKE });
    expect(q.hops.length).toBeGreaterThan(1);
    sound(asked, q);
  });

  it('pays the answerer half, then less for each hop further out, and returns what is left', async () => {
    const q = last(await asking(start, 'Someone who can translate Spanish'));
    const relays = q.hops.slice(0, -1).map((hop) => hop.to);
    expect(q.paid[0]).toEqual({ to: q.answerer, fuel: STAKE / 2 });
    expect(q.paid.slice(1).map((p) => p.to)).toEqual(relays);
    const amounts = q.paid.map((p) => p.fuel);
    expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
    expect(new Set(amounts).size).toBe(amounts.length);
    expect(q.returned).toBe(STAKE - amounts.reduce((a, b) => a + b, 0));
  });

  it('pays nobody when the pod’s Social DNA does not allow the two to work together', async () => {
    const asked = await asking(start, 'A massage');
    const q = last(asked);
    expect(q).toMatchObject({ state: 'refused', paid: [], returned: STAKE });
    expect(q.rule).toMatchObject({ holds: false });
    expect(q.rule!.goal).toMatch(/^allowed\(\w+, new, (yes|no), wellness\)$/);
    expect(balanceOf(asked.synergy.fuel, me(asked))).toBe(GRANT);
  });

  it('returns the stake when nobody within reach holds it', async () => {
    const asked = await asking(start, 'Help with zebra husbandry');
    expect(last(asked)).toMatchObject({ state: 'unanswered', hops: [], returned: STAKE });
    expect(balanceOf(asked.synergy.fuel, me(asked))).toBe(GRANT);
  });

  it('is not sent by someone who cannot cover the stake', async () => {
    let engine = start;
    for (let i = 0; i < 6; i++) engine = await asking(engine, 'Someone who can translate Spanish');
    const q = last(engine);
    expect(q).toMatchObject({ state: 'unfunded', staked: 0, paid: [] });
    expect(balanceOf(engine.synergy.fuel, me(engine))).toBeGreaterThanOrEqual(0);
    expect(balanceOf(engine.synergy.fuel, me(engine))).toBeLessThan(STAKE);
  });

  it('other members’ requests go out as questions too, each sound', () => {
    expect(later.synergy.questions.length).toBeGreaterThan(5);
    expect(later.synergy.questions.some((q) => q.asker !== me(later))).toBe(true);
    for (const q of later.synergy.questions) sound(later, q);
    expect(later.synergy.questions.every((q) => q.day <= later.today)).toBe(true);
  });

  it('a want the member says goes out as a question, and taking up the answer makes an agreement', async () => {
    const said = await step(start, {
      type: 'say',
      kind: 'need',
      text: 'Help translating a flyer into Spanish',
    });
    const q = last(said);
    expect(q).toMatchObject({ asker: me(said), state: 'answered' });
    const agreed = await step(said, { type: 'introduce', questionId: q.id });
    expect(agreed.world.agreements.at(-1)).toMatchObject({
      providerId: q.answerer,
      receiverId: me(said),
      status: 'agreed',
    });
    expect(await step(agreed, { type: 'introduce', questionId: q.id })).toBe(agreed);
    expect(await step(start, { type: 'introduce', questionId: 'q-nothing' })).toBe(start);
  });

  it('SynergyFuel is conserved: whoever asks, whatever for, the book comes to zero and the vault is empty', async () => {
    const texts = [
      'a truck',
      'childcare',
      'guitar lessons',
      'a massage',
      'zebras',
      'carpentry',
      'a web site',
      'sewing',
    ];
    await assert(
      asyncProperty(array(constantFrom(...texts), { maxLength: 8 }), nat(143), async (list, who) => {
        let synergy = later.synergy;
        const asker = later.world.people[who].id;
        for (const [i, text] of list.entries()) {
          synergy = await ask(later.world, synergy, {
            id: `q-test-${i}`,
            asker,
            text,
            tags: text.split(' '),
            category: 'organizing',
            day: later.today,
          });
          expect(totalOf(synergy.fuel)).toBe(0);
          expect(balanceOf(synergy.fuel, VAULT)).toBe(0);
        }
      }),
      { numRuns: 25 },
    );
  }, 60_000);

  it('the same question from the same world always goes the same way', async () => {
    const [a, b] = await Promise.all([asking(start, 'guitar lessons'), asking(start, 'guitar lessons')]);
    expect(last(a)).toEqual(last(b));
  });
});
