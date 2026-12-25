import { beforeAll, describe, expect, it } from 'vitest';
import { monthIn } from '../fixture.ts';
import { startEngine, step, type Engine } from '../engine.ts';
import { keyringFor } from '../keys.ts';
import { selectBucket } from './bucket.ts';
import { selectStream } from './stream.ts';
import { selectTrace, type Trace } from './trace.ts';
import { selectView } from './view.ts';
import { selectWaiting } from './waiting.ts';

let start: Engine;
beforeAll(async () => {
  start = await monthIn();
}, 30_000);

const read = async (engine: Engine, subject: string) => (await selectTrace(engine, subject))!;
const proofs = (trace: Trace) => [...trace.expressions, ...trace.links].map((record) => record.proof);

describe('under the surface of a card', () => {
  it('every card on Home has a trace, and every signature in it checks out', async () => {
    const view = selectView(start);
    const subjects = [
      ...view.waiting.map((item) => item.trace),
      ...view.stream.map((post) => post.trace),
      view.bucket!.trace,
      'credits',
      'me',
      'cohort',
    ];
    expect(subjects.length).toBeGreaterThan(8);
    for (const subject of subjects) {
      const trace = await selectTrace(start, subject);
      expect(trace, subject).not.toBeNull();
      expect(trace!.title.length, subject).toBeGreaterThan(2);
      expect(trace!.about.length, subject).toBeGreaterThan(20);
      expect(structuredClone(trace), subject).toEqual(trace);
      expect(new Set(proofs(trace!)), subject).toEqual(new Set(proofs(trace!).length ? ['verified'] : []));
    }
  });

  it('answers nothing for a card it does not know', async () => {
    expect(await selectTrace(start, 'post:nobody')).toBeNull();
    expect(await selectTrace(start, 'weather')).toBeNull();
  });

  it('shows a record that was changed after it was signed as not matching', async () => {
    const post = selectStream(start, 50).find((p) => p.kind === 'request')!;
    const forged: Engine = {
      ...start,
      network: {
        ...start.network,
        expressions: start.network.expressions.map((e) =>
          e.address === post.address ? { ...e, data: { ...(e.data as object), name: 'Something else' } } : e,
        ),
      },
    };
    const trace = await read(forged, post.trace);
    expect(trace.expressions[0].proof).toBe('failed');
    expect(trace.links[0].proof).toBe('verified');
  });

  it('an invitation is held by the two people it is between and nobody else', async () => {
    const invite = selectWaiting(start).find((item) => item.trace.startsWith('proposal:'))!;
    const trace = await read(start, invite.trace);
    expect(trace.expressions[0]).toMatchObject({ kind: 'Intent', revision: 1 });
    expect(trace.links.map((link) => link.predicate)).toEqual(['proposes']);
    expect(trace.spaces.map((space) => space.kind)).toEqual(['Perspective', 'Perspective']);
    expect(trace.spaces.filter((space) => space.yours)).toHaveLength(1);
  });

  it('saying yes adds the member’s own commitment and a second revision of the invitation, said that day', async () => {
    const invite = selectWaiting(start).find((item) => item.trace.startsWith('proposal:'))!;
    const joined = await step(start, invite.yes.step);
    const trace = await read(joined, invite.trace);
    expect(trace.expressions.map((e) => `${e.kind} ${e.revision}`)).toEqual([
      'Intent 2',
      'Commitment 1',
      'Intent 1',
    ]);
    expect(trace.expressions[1]).toMatchObject({ author: 'You', day: joined.today, proof: 'verified' });
    expect(trace.spaces.some((space) => space.kind === 'Place' && space.yours)).toBe(true);
  });

  it('a request shared with the cohort can be read by the member, and its author’s pod is not theirs', async () => {
    const post = selectStream(start, 50).find((p) => p.kind === 'request' && p.where === 'Portland cohort')!;
    const trace = await read(start, post.trace);
    const cohort = trace.spaces.find((space) => space.kind === 'Community cohort')!;
    expect(cohort).toMatchObject({ people: 144, yours: true });
    expect(trace.spaces.find((space) => space.kind === 'Neighborhood pod')).toMatchObject({
      people: 12,
      yours: false,
    });
  });

  it('answering a request shows the agreement between the two of them', async () => {
    const post = selectStream(start, 50).find((p) => p.kind === 'request' && p.answer)!;
    const agreed = await step(start, post.answer!);
    const trace = await read(agreed, post.trace);
    const agreement = trace.expressions.find((e) => e.kind === 'Commitment')!;
    expect(agreement).toMatchObject({ author: 'You', day: agreed.today });
    expect(agreement.fields).toContainEqual({ label: 'To', value: post.who.name });
    expect(trace.links.map((link) => link.predicate)).toEqual(
      expect.arrayContaining(['satisfies', 'committed']),
    );
  });

  it('a gathering is the host’s offer of places, and going is each person’s own promise', async () => {
    const event = selectStream(start, 50).find((p) => p.kind === 'event' && p.answer)!;
    const going = await step(start, event.answer!);
    const trace = await read(going, event.trace);
    expect(trace.expressions[0]).toMatchObject({ kind: 'Intent', author: event.who.name });
    expect(trace.expressions[1]).toMatchObject({ kind: 'Commitment', author: 'You', day: going.today });
    expect(trace.expressions[1].fields).toContainEqual({ label: 'Amount', value: '1 seat' });
    expect(trace.spaces.at(-1)).toMatchObject({ kind: 'Community cohort', yours: true });
  });

  it('backing a bucket is on the cohort’s ledger at once, and the ledger still comes to zero', async () => {
    const bucket = selectBucket(start)!;
    const backed = await step(start, bucket.amounts[1].step!);
    const trace = await read(backed, bucket.trace);
    expect(trace.credits[0]).toMatchObject({ day: backed.today, from: 'You', to: bucket.name, amount: 20 });
    expect(trace.expressions[0]).toMatchObject({ kind: 'Economic event', author: 'You', day: backed.today });
    expect(trace.ledger).toEqual({ total: 0 });
  });

  it('the member’s credits show what they hold, how far they may go below zero, and every movement', async () => {
    const trace = await read(start, 'credits');
    expect(trace.ledger).toEqual({ balance: 90, limit: 50, total: 0 });
    expect(trace.credits.reduce((sum, c) => sum + (c.to === 'You' ? c.amount : -c.amount), 0)).toBe(90);
    expect(trace.credits.map((c) => c.day)).toEqual(trace.credits.map((c) => c.day).sort((a, b) => b - a));
  });

  it('the member’s agent starts with the record that establishes their key', async () => {
    const trace = await read(start, 'me');
    expect(trace.expressions[0]).toMatchObject({ kind: 'Key inception', author: 'You', proof: 'verified' });
    expect(trace.expressions.length).toBeLessThanOrEqual(8);
  });

  it('a question shows the way it went, what was staked and paid, and the rule that let it be paid', async () => {
    const asked = await step(start, { type: 'ask', text: 'Someone who can translate Spanish' });
    const q = asked.synergy.questions.at(-1)!;
    const trace = await read(asked, `question:${q.id}`);
    expect(trace.path).toMatchObject({ state: 'answered', staked: 16, reached: q.reached });
    expect(trace.path!.hops[0].from).toBe('You');
    expect(trace.path!.hops.map((hop) => hop.tie).every((tie) => tie.length > 3)).toBe(true);
    expect(trace.path!.paid.reduce((sum, p) => sum + p.fuel, 0) + trace.path!.returned).toBe(16);
    expect(trace.rule).toMatchObject({ name: 'Restore the Village', holds: true, goal: q.rule!.goal });
    expect(trace.rule!.lines.length).toBeGreaterThan(0);
    expect(trace.fuel!.synergy).toBe(48 - 16 + trace.path!.returned);
  });

  it('a post a rule keeps from the member shows the rule, the goal that was asked and that it does not hold', async () => {
    const blocked = selectStream(start, 50).find((p) => p.blocked)!;
    const trace = await read(start, blocked.trace);
    expect(trace.rule).toMatchObject({ holds: false });
    expect(trace.rule!.goal).toMatch(/^allowed\(/);
    expect(trace.rule!.lines.join(' ')).toContain('at_least');
    const open = selectStream(start, 50).find((p) => p.kind === 'request' && p.answer)!;
    expect((await read(start, open.trace)).rule).toMatchObject({ holds: true });
  });

  it('what Blue brought says why, with shares that make up the whole score', async () => {
    const item = selectWaiting(start).find((w) => w.trace.startsWith('gathering:'))!;
    const trace = await read(start, item.trace);
    expect(trace.match!.reasons.length).toBeGreaterThan(1);
    expect(trace.match!.reasons.reduce((sum, r) => sum + r.share, 0)).toBeCloseTo(1, 5);
    expect(trace.match!.tokens.every((address) => address.startsWith('dat://'))).toBe(true);
  });

  it('a shared space says whose devices hold it and what that costs a day', async () => {
    const trace = await read(start, 'credits');
    const cohort = trace.spaces.find((space) => space.kind === 'Community cohort')!;
    expect(cohort.hosting!.hosts).toHaveLength(3);
    expect(cohort.hosting!.bytes).toBeGreaterThan(100_000);
    expect(cohort.hosting!.perDay).toBeGreaterThan(0);
    expect(trace.spaces.find((space) => space.kind === 'Perspective')!.hosting).toBeUndefined();
    expect(trace.fuel).toEqual({ synergy: expect.any(Number), hosting: expect.any(Number) });
  });

  it('shows at most a screenful and counts the rest', async () => {
    const trace = await read(start, 'cohort');
    expect(trace.expressions).toHaveLength(8);
    expect(trace.links).toHaveLength(12);
    expect(trace.more.expressions).toBeGreaterThan(0);
    expect(trace.more.links).toBeGreaterThan(0);
  });

  it('in a browser without Ed25519 the same records are there, marked unsigned', async () => {
    const real = crypto.subtle.importKey.bind(crypto.subtle);
    crypto.subtle.importKey = ((format: string, ...rest: unknown[]) =>
      format === 'pkcs8'
        ? Promise.reject(new DOMException('Unrecognized name.', 'NotSupportedError'))
        : (real as (...args: unknown[]) => Promise<CryptoKey>)(
            format,
            ...rest,
          )) as typeof crypto.subtle.importKey;
    try {
      keyringFor(11);
      const trace = await read(await startEngine(11), 'cohort');
      expect(trace.expressions.length).toBeGreaterThan(0);
      expect(new Set(proofs(trace))).toEqual(new Set(['unsigned']));
    } finally {
      crypto.subtle.importKey = real;
    }
  }, 60_000);
});
