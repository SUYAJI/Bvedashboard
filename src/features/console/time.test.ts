import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { time } from './time.ts';

let frame: FrameRequestCallback | undefined;
let clock = 1000;

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (next: FrameRequestCallback) => {
    frame = next;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => (frame = undefined));
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});
afterEach(() => {
  time.pause();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('a first frame stamped before it began to play does not go back past day 1', () => {
  time.go(1);
  time.play();
  // Browsers stamp a frame with when it started, which can be before the click that asked for it.
  frame?.(clock - 12);
  expect(time.day()).toBe(1);
});

test('it plays on to the last day and stops there', () => {
  time.go(1);
  time.play();
  for (let i = 0; i < 400; i++) frame?.((clock += 100));
  expect(time.day()).toBe(90);
});
