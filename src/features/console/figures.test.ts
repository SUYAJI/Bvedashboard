import { expect, test } from 'vitest';
import { cycleOf } from '../../network/forecast.ts';
import { startEngine } from '../../network/engine.ts';
import { selectConsole } from '../../network/select/console.ts';
import { soFar } from './figures.ts';

test('what the line of time counts up to on day 90 is what the whole cycle comes to', async () => {
  const engine = await startEngine();
  const { weeks, totals } = selectConsole(engine, []);
  expect(weeks).toEqual(cycleOf(engine.world, engine.gone).weeks);
  const end = soFar(weeks, 90);
  expect(end).toMatchObject({
    worth: totals.worth,
    hours: totals.hours,
    meals: totals.meals,
    open: totals.open,
  });
});
