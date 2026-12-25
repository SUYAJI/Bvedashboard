// The moment of the cycle the console is showing. It is the console's own: moving through it does
// not move the member's day. The stage reads it on every frame, and the words once a day.
import { useSyncExternalStore } from 'react';

export const LENGTH = 90;
/** Seconds the whole cycle takes to play. */
const SECONDS = 30;

let day = 1;
let playing = false;
let shown = { day: 1, playing: false };
let frame = 0;
const readers = new Set<() => void>();
const followers = new Set<(day: number) => void>();

function tell() {
  followers.forEach((follow) => follow(day));
  const whole = Math.floor(day);
  if (whole === shown.day && playing === shown.playing) return;
  shown = { day: whole, playing };
  readers.forEach((read) => read());
}

function run() {
  cancelAnimationFrame(frame);
  let last = performance.now();
  const tick = (now: number) => {
    // A tab that was away does not jump ahead, and a first frame stamped before `last` does not go back.
    const gone = Math.max(0, Math.min(100, now - last));
    day = Math.min(LENGTH, day + (gone / 1000 / SECONDS) * (LENGTH - 1));
    last = now;
    if (day >= LENGTH) playing = false;
    tell();
    if (playing) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

export const time = {
  day: () => day,
  /** Go to a day and stay there. */
  go(to: number) {
    playing = false;
    day = Math.max(1, Math.min(LENGTH, to));
    tell();
  },
  /** Play on from here, or from the first day once the last one has been reached. */
  play() {
    if (day >= LENGTH) day = 1;
    playing = true;
    tell();
    run();
  },
  pause() {
    playing = false;
    tell();
  },
  /** Every small step of it, for a line that moves with it. */
  follow(follow: (day: number) => void) {
    followers.add(follow);
    follow(day);
    return () => void followers.delete(follow);
  },
};

const subscribe = (read: () => void) => {
  readers.add(read);
  return () => void readers.delete(read);
};

/** The day being shown, and whether it is moving. */
export const useTime = () => useSyncExternalStore(subscribe, () => shown);
