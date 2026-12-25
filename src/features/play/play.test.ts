import { array, assert, constantFrom, property, tuple } from 'fast-check';
import { Story } from 'inkjs';
import { beforeAll, describe, expect, it } from 'vitest';
import { startEngine, step, type Engine } from '../../network/engine.ts';
import { selectView, type View } from '../../network/select/view.ts';
import { ROLES } from '../blueprint/roles.ts';
import { tokensOf } from '../me/modules.ts';
import { Narrator } from './blue/narrate.ts';
import story from './blue/play.ink';
import { canHelp, carryOn, ENOUGH, gather, type Introduction } from './cooperation/pod.ts';
import { GIFT_IDS, giftOf, rarest, together } from './gifts/gifts.ts';
import { bought, CHAIN_STAYS, follow, redraw, SHOPS, YOU, type Line } from './town/town.ts';
import {
  becomes,
  EMPTY,
  left,
  NEEDED,
  PART_IDS,
  PARTS,
  pour,
  SHARES,
  short,
  signed,
  USUAL,
  votes,
  type Split,
} from './value/value.ts';
import { threadBetween, type Point } from './weave/thread.ts';

let engine: Engine;
let pod: View['me']['pod'];
beforeAll(async () => {
  engine = await startEngine();
  pod = selectView(engine).me.pod;
}, 30_000);

describe('Cooperation Builder', () => {
  it('seats eight of the member’s own pod, each with something exactly one other needs', () => {
    const people = gather(pod);
    expect(people).toHaveLength(8);
    expect(new Set(people.map((p) => p.can)).size).toBe(8);
    expect(people.map((p) => p.needs).sort()).toEqual(people.map((p) => p.can).sort());
    for (const helper of people) {
      const fits = people.filter((other) => canHelp(people, helper.id, other.id));
      expect(fits.map((p) => p.needs)).toEqual([helper.can]);
      expect(fits[0].id).not.toBe(helper.id);
    }
  });

  it('carries on by itself after any three introductions, until nobody is left waiting', () => {
    const people = gather(pod);
    const all = people.map(({ id }): Introduction => [
      id,
      people.find((other) => canHelp(people, id, other.id))!.id,
    ]);
    for (let a = 0; a < 8; a++)
      for (let b = a + 1; b < 8; b++)
        for (let c = b + 1; c < 8; c++) {
          const made = [all[a], all[b], all[c]];
          const everyone = [...made, ...carryOn(people, made)];
          expect(made).toHaveLength(ENOUGH);
          expect(new Set(everyone.map(([, helped]) => helped)).size).toBe(8);
          expect(everyone).toHaveLength(8);
        }
  });
});

describe('Local Economy', () => {
  const ids = [YOU, ...SHOPS.map((shop) => shop.id)];
  const lines = array(tuple(constantFrom(...ids), constantFrom(...ids)), { maxLength: 20 }).map((drawn) =>
    drawn.reduce<Line[]>((all, [from, to]) => redraw(all, { from, to }), []),
  );

  it('never makes money: however the town is drawn, $100 does at most $500 of work', () => {
    assert(
      property(lines, (drawn) => {
        const { total, turns, took } = follow(drawn);
        expect(total).toBeLessThanOrEqual(500);
        expect(Object.values(took).reduce((sum, n) => sum + n, 0)).toBeCloseTo(
          turns.flat().reduce((sum, move) => sum + move.amount, 0),
        );
        for (const [i, turn] of turns.slice(1).entries()) {
          const sum = (moves: typeof turn) => moves.reduce((all, move) => all + move.amount, 0);
          expect(sum(turn)).toBeLessThanOrEqual(sum(turns[i]));
        }
      }),
    );
  });

  it('stops where a place buys from nobody nearby, and says where that was', () => {
    const chain = [
      { from: YOU, to: 'market' },
      { from: 'market', to: 'farm' },
    ];
    expect(follow(chain)).toMatchObject({ total: 180, stopped: 'farm' });
    expect(follow([...chain, { from: 'farm', to: 'market' }]).stopped).toBeNull();
    expect(follow([]).total).toBe(0);
    expect(follow(chain).total).toBeGreaterThan(CHAIN_STAYS);
  });

  it('knows what anyone would buy from anyone else, and takes a line back when it is drawn twice', () => {
    for (const from of ids)
      for (const { id: to } of SHOPS) if (from !== to) expect(bought({ from, to })).toBeTruthy();
    const line = { from: YOU, to: 'farm' };
    expect(redraw(redraw([], line), line)).toEqual([]);
    expect(redraw([], { from: 'farm', to: YOU })).toEqual([]);
  });
});

describe('Blueprint DNA', () => {
  const pairs = GIFT_IDS.flatMap((a) => GIFT_IDS.filter((b) => b !== a).map((b) => [a, b] as const));

  it('gives every two gifts a name of their own, whichever was taken first', () => {
    for (const [a, b] of pairs) expect(together(a, b)).toBe(together(b, a));
    expect(new Set(pairs.map(([a, b]) => together(a, b).title)).size).toBe(15);
  });

  it('can lead to each of the nine roles', () => {
    expect(new Set(pairs.map(([a, b]) => together(a, b).role))).toEqual(new Set(Object.keys(ROLES)));
  });

  it('finds the gift the member’s pod has least of', () => {
    const { gift, others } = rarest(GIFT_IDS, pod);
    const count = (id: string) => pod.filter((person) => giftOf(person) === id).length;
    expect(others).toHaveLength(count(gift));
    for (const id of GIFT_IDS) expect(count(id)).toBeGreaterThanOrEqual(others.length);
  });
});

describe('Value Distribution', () => {
  it('never pours more than there is, or takes back more than was poured', () => {
    const moves = array(tuple(constantFrom(...PART_IDS), constantFrom(1 as const, -1 as const)));
    assert(
      property(moves, (all) => {
        const split = all.reduce<Split>((now, [id, by]) => pour(now, id, by), EMPTY);
        expect(left(split)).toBeGreaterThanOrEqual(0);
        for (const id of PART_IDS) expect(split[id]).toBeGreaterThanOrEqual(0);
      }),
    );
  });

  it('shows the usual way leaving two of the four short, and the pod turning it down', () => {
    expect(left(USUAL)).toBe(0);
    expect(short(USUAL)).toHaveLength(2);
    expect(signed(votes(USUAL, pod))).toBeLessThan(NEEDED);
  });

  it('can be signed by all twelve, and everyone who holds out says why', () => {
    const splits: Split[] = [];
    for (let workers = 0; workers <= SHARES; workers++)
      for (let community = 0; community <= SHARES - workers; community++)
        for (let regeneration = 0; regeneration <= SHARES - workers - community; regeneration++)
          splits.push({
            workers,
            community,
            regeneration,
            reinvestment: SHARES - workers - community - regeneration,
          });
    const cast = splits.map((split) => votes(split, pod));
    expect(cast.some((all) => signed(all) === 12)).toBe(true);
    for (const vote of cast.flat()) expect(vote.yes || Boolean(vote.says)).toBe(true);
    // Covering the floors is not enough by itself, so the vote is worth holding.
    const bare = Object.fromEntries(PART_IDS.map((id) => [id, PARTS[id].floor])) as Split;
    expect(signed(votes({ ...bare, reinvestment: SHARES - 10 }, pod))).toBeLessThan(12);
    expect(becomes(USUAL).map((made) => made.count)).toEqual([140, 8, 10, 10]);
  });
});

describe('Blue in the experiences', () => {
  /** Every place in the story the pages name. */
  const knots = Object.values(
    import.meta.glob<string>('./*/*.tsx', { query: '?raw', import: 'default', eager: true }),
  ).flatMap((source) => source.match(/'(?:coop|town|gift|value)_[a-z]+'/g) ?? []);
  const vars = { a: 'Maya', b: 'Theo', c: 'June', thing: 'bread', other: 'a van', n: 3, m: 2, sum: 'five' };

  it('has something to say at every place the pages name, and an answer to every question', () => {
    expect(new Set(knots).size).toBeGreaterThan(25);
    const blue = new Narrator();
    for (const at of new Set(knots.map((knot) => knot.slice(1, -1)))) {
      const { text, ask } = blue.say({ at, vars });
      expect(text, at).not.toBe('');
      expect(text, at).not.toMatch(/—|\s{2}|undefined/);
      if (ask) expect(blue.answer().text, `${at}: ${ask}`).not.toBe('');
    }
  });

  it('leaves nothing in the story that no page asks for', () => {
    const named = new Set(knots.map((knot) => knot.slice(1, -1)));
    const written = [...(new Story(story).mainContentContainer.namedOnlyContent?.keys() ?? [])].filter(
      (knot) => /^(coop|town|gift|value)_/.test(knot),
    );
    expect(written.length).toBeGreaterThan(25);
    expect(written.filter((knot) => !named.has(knot))).toEqual([]);
  });

  it('says who else in the pod has the gift in words that fit the number', () => {
    const blue = new Narrator();
    const at = (n: number) =>
      blue.say({ at: 'gift_pod', vars: { ...vars, a: 'Healer', b: 'Sage', n, sum: 'Four' } }).text;
    expect(at(0)).toContain('nobody in it');
    expect(at(1)).toContain('Only June was a Healer');
    expect(at(4)).toContain('Four of them are Healers too');
  });
});

describe('a thread between two people', () => {
  const field: Point = [1200, 420];
  const from: Point = [100, 200];
  const to: Point = [1100, 200];

  it('is the same every time, and starts and ends where they stand', () => {
    const one = threadBetween('a-b', from, to);
    expect(threadBetween('a-b', from, to)).toEqual(one);
    expect(one.line[0]).toEqual(from);
    expect(one.line.at(-1)![0]).toBeCloseTo(to[0]);
    expect(one.line.at(-1)![1]).toBeCloseTo(to[1]);
  });

  it('goes around someone standing in its way, without leaving the field', () => {
    for (const x of [300, 600, 900]) {
      const other: Point = [x, 200];
      const { line } = threadBetween('a-b', from, to, { others: [other], cards: [], clear: 50, field });
      expect(Math.min(...line.map((p) => Math.hypot(p[0] - other[0], p[1] - other[1])))).toBeGreaterThan(40);
      for (const [, y] of line) expect(y > 0 && y < field[1]).toBe(true);
    }
  });
});

describe('finishing one', () => {
  it('pays once and leaves a token with its name in the member’s Blueprint', async () => {
    const earn = {
      type: 'earn',
      key: 'lesson:local-economy',
      credits: selectView(engine).pays.lesson,
      learned: 'Local Economy',
    } as const;
    const once = await step(engine, earn);
    expect(await step(once, earn)).toBe(once);
    const { me, said } = selectView(once);
    expect(said.earned).toContain('lesson:local-economy');
    expect(tokensOf(me, 'learning').map((token) => token.name)).toEqual(['Local Economy']);
    expect(tokensOf(selectView(engine).me, 'learning')).toEqual([]);
  });
});
