// The weeks of a cycle turned into days, so the city can be shown at any moment of it.
import type { Page } from '../../../show/live.ts';

type Console = Page<'console'>;
type Week = Console['weeks'][number];

export interface Days {
  /** For each day and pod: what its people have given so far, from 0 to 1 of the most any pod gives. */
  given: Float32Array[];
  /** For each day and pod: how awake it is, from 0 to a little over 1. */
  wake: Float32Array[];
  /** For each pod and day: what its people gave around that day, smoothed, from 0 to 1. */
  ridges: Float32Array[];
}

/** How many days a gift keeps its pod warm. */
const WARMTH = 9;
/** Days either side that a ridge is smoothed over. */
const SPREAD = 2.6;

export function daysOf(weeks: readonly Week[], pods: number, length: number): Days {
  const daily = Array.from({ length: length + 1 }, () => new Float32Array(pods));
  for (const move of weeks.flatMap((week) => week.moves))
    if (move.day <= length) {
      daily[move.day][move.from] += move.worth / 2;
      daily[move.day][move.to] += move.worth / 2;
    }
  const total = new Float32Array(pods);
  const warm = new Float32Array(pods);
  const given: Float32Array[] = [];
  const warmth: Float32Array[] = [];
  for (const day of daily) {
    for (let pod = 0; pod < pods; pod++) {
      total[pod] += day[pod];
      warm[pod] = warm[pod] * (1 - 1 / WARMTH) + day[pod] / WARMTH;
    }
    given.push(total.slice());
    warmth.push(warm.slice());
  }
  const most = Math.max(1, ...total);
  const warmest = Math.max(1, ...warmth.flatMap((day) => [...day]));
  const ridges = Array.from({ length: pods }, (_, pod) =>
    Float32Array.from({ length: length + 1 }, (_, day) => {
      let sum = 0;
      for (let near = Math.max(0, day - 8); near <= Math.min(length, day + 8); near++)
        sum += daily[near][pod] * Math.exp(-((near - day) ** 2) / (2 * SPREAD ** 2));
      return sum;
    }),
  );
  const peak = Math.max(1, ...ridges.flatMap((ridge) => [...ridge]));
  return {
    given: given.map((day) => day.map((n) => n / most)),
    // A pod that has given a lot stays lit, and one that is busy now is brighter still.
    wake: given.map((day, i) =>
      day.map((n, pod) => 0.72 * (n / most) ** 0.62 + 0.42 * (warmth[i][pod] / warmest)),
    ),
    ridges: ridges.map((ridge) => ridge.map((n) => n / peak)),
  };
}

/** The value for a moment between two days. */
export const between = (days: readonly Float32Array[], day: number, i: number) => {
  const from = Math.max(0, Math.min(days.length - 1, Math.floor(day)));
  const to = Math.min(days.length - 1, from + 1);
  return days[from][i] + (days[to][i] - days[from][i]) * (day - from);
};
