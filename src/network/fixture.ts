// A world for tests that need a member with some history: they joined the crew Blue first put to
// them on day 1, and thirty-three days have gone by.
import { startEngine, step, type Engine } from './engine.ts';
import { selectWaiting } from './select/waiting.ts';

let made: Promise<Engine> | undefined;

async function make(): Promise<Engine> {
  let engine = await startEngine();
  const place = selectWaiting(engine).find((item) => item.trace.startsWith('place:'))!;
  engine = await step(engine, place.yes.step);
  for (let day = 0; day < 33; day++) engine = await step(engine, { type: 'next-day' });
  return engine;
}

/** The same world every time it is asked for, on day 34. */
export const monthIn = () => (made ??= make());
