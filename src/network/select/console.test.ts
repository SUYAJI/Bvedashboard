import { beforeAll, describe, expect, it } from 'vitest';
import { startEngine, step, type Engine } from '../engine.ts';
import { monthIn } from '../fixture.ts';
import type { Part } from '../forecast.ts';
import { selectConsole } from './console.ts';

let fresh: Engine;
let later: Engine;
beforeAll(async () => {
  fresh = await startEngine();
  later = await monthIn();
}, 30_000);

describe('the console', () => {
  it('has every week of the cycle, whatever day it is', () => {
    for (const engine of [fresh, later]) {
      const { weeks, people, pods } = selectConsole(engine, []);
      expect(weeks.map((week) => week.week)).toEqual(Array.from({ length: 13 }, (_, i) => i));
      for (const week of weeks) {
        expect(week.hours).toHaveLength(people.length);
        expect(week.levels).toHaveLength(people.length);
        expect(week.coop).toHaveLength(pods.length);
        for (const move of week.moves) {
          expect(Math.floor((move.day - 1) / 7)).toBe(week.week);
          expect(pods[move.from] && pods[move.to]).toBeTruthy();
        }
      }
    }
  });

  it('shows what is ahead as the engine then has it', async () => {
    const expected = selectConsole(fresh, []).weeks;
    let engine = fresh;
    for (let day = 0; day < 15; day++) engine = await step(engine, { type: 'next-day' });
    expect(selectConsole(engine, []).weeks).toEqual(expected);
  });

  it('starts with the Storehouse and builds from there', () => {
    const { weeks } = selectConsole(fresh, []);
    const open = weeks.map((week) => week.places.filter((place) => place.running).map((p) => p.id));
    expect(open[0]).toEqual(['pj-storehouse']);
    expect(open.at(-1)!.length).toBeGreaterThan(6);
    expect(weeks[0].moves).toHaveLength(0);
  });

  it('comes to less without any one of its parts', () => {
    const { totals } = selectConsole(fresh, []);
    const lacking = (part: Part) => selectConsole(fresh, [part]).without!.totals;
    expect(lacking('store').meals).toBeLessThan(totals.meals / 2);
    expect(lacking('fund').open).toBeLessThan(totals.open);
    expect(lacking('credits').hours).toBeLessThan(totals.hours);
  });

  it('takes the member out when asked, and only then', () => {
    expect(selectConsole(fresh, []).you.gave).toBe(false);
    expect(selectConsole(later, []).you.gave).toBe(true);
    expect(selectConsole(later, ['you']).without!.weeks).toEqual(selectConsole(fresh, []).weeks);
  });
});
