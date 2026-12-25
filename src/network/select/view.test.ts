import { array, assert, asyncProperty, constantFrom } from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { monthIn } from '../fixture.ts';
import { ledgerTotal } from '../credits.ts';
import { CYCLE_LENGTH } from '../cycle.ts';
import { replay, startEngine, step, type Engine, type Step } from '../engine.ts';
import { keyringFor } from '../keys.ts';
import { selectBucket } from './bucket.ts';
import { selectEcosystem } from './ecosystem.ts';
import { selectGatherings } from './gatherings.ts';
import { selectMember } from './member.ts';
import { selectStream } from './stream.ts';
import { selectView } from './view.ts';
import { selectWaiting } from './waiting.ts';

let start: Engine;
beforeAll(async () => {
  start = await monthIn();
}, 30_000);

const days = async (engine: Engine, n: number) => {
  for (let i = 0; i < n; i++) engine = await step(engine, { type: 'next-day' });
  return engine;
};

describe('the view the screens hold', () => {
  it('is plain data, so it can cross from the worker to the page', () => {
    const view = selectView(start);
    expect(structuredClone(view)).toEqual(view);
    expect(view.signed).toBe(true);
    expect(view.pod.members).toHaveLength(12);
    expect(view.spaces.map((space) => space.of)).toEqual([12, 144]);
  });

  it('counts the cohort from the world: twelve pods, every member, and what has moved', () => {
    const eco = selectEcosystem(start);
    expect(eco).toMatchObject({ pods: 12, members: 144 });
    expect(eco.inStep).toBeLessThanOrEqual(eco.members);
    expect(eco.weekly.reduce((a, b) => a + b, 0)).toBe(eco.circulation);
    for (const share of [eco.cooperation, eco.agreementsKept]) {
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThanOrEqual(100);
    }
  });

  it('lists what is still to come, soonest first, and never something past', () => {
    const gatherings = selectGatherings(start);
    expect(gatherings.length).toBeGreaterThan(0);
    expect(gatherings.every((g) => g.day >= start.today)).toBe(true);
    expect(gatherings.map((g) => g.day)).toEqual(gatherings.map((g) => g.day).sort((a, b) => a - b));
    expect(gatherings[0].when).toMatch(/^(This|Tomorrow|In \d+ days)/);
  });
});

describe('what the member does', () => {
  it('everything Blue has waiting can be said yes to, and a yes takes it off the list', async () => {
    const waiting = selectWaiting(start);
    expect(waiting.length).toBeGreaterThan(1);
    let engine = start;
    for (const item of waiting) {
      const fresh = selectWaiting(engine).find((next) => next.id === item.id);
      if (!fresh) continue;
      const after = await step(engine, fresh.yes.step);
      expect(after, item.title).not.toBe(engine);
      expect(selectWaiting(after).map((next) => next.id)).not.toContain(item.id);
      engine = after;
    }
    expect(ledgerTotal(engine.world)).toBe(0);
  });

  it('a suggestion the member passed on is not brought up again', () => {
    const [first] = selectWaiting(start);
    expect(selectWaiting(start, [first.id]).map((item) => item.id)).not.toContain(first.id);
  });

  it('accepting an invitation puts the member on the crew and pays them for the hours', async () => {
    const invite = selectWaiting(start).find((item) => item.yes.label === 'Join')!;
    const joined = await step(start, invite.yes.step);
    expect(
      joined.world.commitments.filter((c) => c.personId.startsWith('you') && c.status === 'active'),
    ).toHaveLength(1);
    const later = await days(joined, 9);
    expect(selectMember(later).credits).toBeGreaterThan(selectMember(joined).credits);
  });

  it('answering a request makes an agreement the other person can see, and it is kept within days', async () => {
    const post = selectStream(start, 50).find((p) => p.kind === 'request' && p.answer)!;
    const agreed = await step(start, post.answer!);
    const mine = selectStream(agreed, 50).find((p) => p.address === post.address)!;
    expect(mine).toMatchObject({ state: 'mine', answer: null });
    expect(agreed.world.agreements.at(-1)).toMatchObject({ status: 'agreed', receiverId: post.who.id });
    // Their half of the agreement is filed in the member's name, and is not something they said.
    expect(selectView(agreed).said).toMatchObject({ have: undefined, note: null });
    const later = await days(agreed, 9);
    expect(later.world.agreements.find((a) => a.id === agreed.world.agreements.at(-1)!.id)!.status).toBe(
      'completed',
    );
  });

  it('a post the pod’s rules keep from the member says why and cannot be answered', async () => {
    const blocked = selectStream(start, 50).filter((p) => p.blocked);
    expect(blocked.length).toBeGreaterThan(0);
    for (const post of blocked) expect(post.answer).toBeNull();
    const produce = start.world.postings.find(
      (p) => p.kind === 'need' && p.resource === 'item' && p.status === 'open',
    )!;
    expect(await step(start, { type: 'answer', postingId: produce.id })).toBe(start);
  });

  it('backing a bucket moves credits from the member to the place, one for each dollar', async () => {
    const bucket = selectBucket(start)!;
    const before = selectMember(start).credits;
    const backed = await step(start, bucket.amounts[1].step!);
    const after = selectBucket(backed)!;
    expect(selectMember(backed).credits).toBe(before - 20);
    expect(after).toMatchObject({
      id: bucket.id,
      raised: bucket.raised + 20,
      backed: 20,
      funders: bucket.funders + 1,
    });
    expect(ledgerTotal(backed.world)).toBe(0);
  });

  it('nobody backs a bucket with credits they do not hold', async () => {
    const bucket = selectBucket(start)!;
    const [, projectId] = Object.values(bucket.amounts[0].step!) as string[];
    const tooMuch: Step = {
      type: 'back',
      projectId,
      requirementId: bucket.id,
      credits: selectMember(start).credits + 1,
    };
    const after = await step(start, tooMuch);
    // The engine takes no more than the bucket still needs, and never more than the member holds.
    expect(selectMember(after).credits).toBeGreaterThanOrEqual(0);
    expect(ledgerTotal(after.world)).toBe(0);
  });

  it('what the member types becomes an offer in their own words, filed by its subject', async () => {
    const said = await step(start, { type: 'say', kind: 'offer', text: '  A truck on   Sundays ' });
    const mine = said.world.postings.at(-1)!;
    expect(mine).toMatchObject({
      kind: 'offer',
      title: 'A truck on Sundays',
      category: 'mobility',
      status: 'open',
    });
    expect(selectView(said).said).toMatchObject({
      have: 'A truck on Sundays',
      note: 'You said “A truck on Sundays”. It is in your pod’s stream now, and I am watching for someone it fits.',
    });
  });

  it('taking part pays once, and the cohort issues what is paid', async () => {
    const earn: Step = { type: 'earn', key: 'lesson:local-economy', credits: selectView(start).pays.lesson };
    const once = await step(start, earn);
    expect(selectMember(once).credits).toBe(selectMember(start).credits + 10);
    expect(await step(once, earn)).toBe(once);
    expect(await step(start, { type: 'earn', key: 'x', credits: 5000 })).toBe(start);
    expect(selectView(once).said.earned).toEqual(['lesson:local-economy']);
    expect(ledgerTotal(once.world)).toBe(0);
  });

  it('joining the cycle is said once', async () => {
    const joined = await step(start, { type: 'join-cycle' });
    expect(selectView(joined).said.inCycle).toBe(true);
    expect(await step(joined, { type: 'join-cycle' })).toBe(joined);
  });

  it('a want the member says comes back from the cohort as something waiting, with the way it went', async () => {
    const first = await startEngine();
    const said = await step(first, {
      type: 'say',
      kind: 'need',
      text: 'Help translating a flyer into Spanish',
    });
    const item = selectWaiting(said).find((w) => w.id.startsWith('asked-'))!;
    expect(item.lines[0]).toMatch(
      /^I asked around for “Help translating a flyer into Spanish”\. It went You → /,
    );
    expect(item.lines[1]).toContain('SynergyFuel');
    expect(item.why).toContain('allowed(');
    const agreed = await step(said, item.yes.step);
    expect(selectWaiting(agreed).some((w) => w.id === item.id)).toBe(false);
    expect(selectView(agreed).fuel.synergy).toBeLessThan(48);
  }, 30_000);

  it('says why a question came to nothing', async () => {
    const first = await startEngine();
    const refused = selectView(await step(first, { type: 'ask', text: 'A massage' }));
    expect(refused.said.note).toContain('Social DNA asks for more trust');
    const nobody = selectView(await step(first, { type: 'ask', text: 'Help with zebra husbandry' }));
    expect(nobody.said.note).toContain('nobody holds it yet');
    expect(nobody.fuel.synergy).toBe(48);
  }, 30_000);

  it('what the member closes to Blue, Blue does not bring', async () => {
    const open = selectWaiting(start);
    expect(open.some((w) => w.trace.startsWith('gathering:') || w.trace.startsWith('proposal:'))).toBe(true);
    const closed = selectWaiting(start, [], { offers: true, schedule: false, credits: true });
    expect(closed.some((w) => /^(gathering|proposal|place):/.test(w.trace))).toBe(false);
    expect(selectView(start).blue).toMatchObject({ role: 'Personal' });
  });

  it('the same steps always lead to the same view', async () => {
    const first = await startEngine();
    const steps: Step[] = [
      selectWaiting(first)[0].yes.step,
      { type: 'say', kind: 'need', text: 'Childcare on Saturdays' },
      { type: 'next-day' },
      { type: 'next-day' },
      { type: 'next-day' },
    ];
    const [a, b] = await Promise.all([replay(first.seed, steps), replay(first.seed, steps)]);
    expect(selectView(a)).toEqual(selectView(b));
    expect(a.steps).toEqual(steps);
    expect(a.today).toBe(4);
  }, 30_000);

  it('a visitor arrives on day 1 with no credits, and Blue already has something for them', async () => {
    const view = selectView(await startEngine());
    expect(view.cycle).toEqual({ day: 1, length: 90, phase: 'Vision' });
    expect(view.member).toMatchObject({ credits: 0, trust: 'new' });
    expect(view.waiting.length).toBeGreaterThan(0);
    expect(view.stream.length).toBeGreaterThan(3);
    expect(view.bucket).toMatchObject({ group: 'Montavilla fund', room: 0 });
    expect(view.pod.members).toHaveLength(12);
  }, 30_000);

  it('whatever the member does and however many days pass, the credits still come to zero', async () => {
    const moves = array(constantFrom('yes', 'answer', 'back', 'day', 'day', 'day'), { maxLength: 12 });
    await assert(
      asyncProperty(moves, async (list) => {
        let engine = start;
        for (const move of list) {
          const next: Step | null | undefined =
            move === 'day'
              ? { type: 'next-day' }
              : move === 'yes'
                ? selectWaiting(engine)[0]?.yes.step
                : move === 'answer'
                  ? selectStream(engine, 50).find((p) => p.answer)?.answer
                  : selectBucket(engine)?.amounts.find((a) => a.step)?.step;
          if (next) engine = await step(engine, next);
          expect(ledgerTotal(engine.world)).toBe(0);
          expect(structuredClone(selectView(engine)).cycle.day).toBe(engine.today);
        }
      }),
      { numRuns: 6 },
    );
  }, 120_000);

  it('the cycle ends on day ninety and no day comes after it', async () => {
    const last = { ...start, today: CYCLE_LENGTH };
    expect(await step(last, { type: 'next-day' })).toBe(last);
  });
});

describe('a browser without Ed25519', () => {
  it('still gives every agent an identifier and runs unsigned', async () => {
    const real = crypto.subtle.importKey.bind(crypto.subtle);
    crypto.subtle.importKey = ((format: string, ...rest: unknown[]) =>
      format === 'pkcs8'
        ? Promise.reject(new DOMException('Unrecognized name.', 'NotSupportedError'))
        : (real as (...args: unknown[]) => Promise<CryptoKey>)(
            format,
            ...rest,
          )) as typeof crypto.subtle.importKey;
    try {
      // A seed nobody has used, so no key made earlier is remembered.
      const keyring = keyringFor(7);
      expect(await keyring.did('p-imani')).toMatch(/^did:key:z/);
      expect(await keyring.sign('p-imani', 'hello')).toBe('');
      const view = selectView(await startEngine(7));
      expect(view.signed).toBe(false);
      expect(view.pod.members).toHaveLength(12);
    } finally {
      crypto.subtle.importKey = real;
    }
  }, 60_000);
});
