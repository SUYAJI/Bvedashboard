// The 90-day cycle every screen and the engine share. The engine keeps time in weeks; the cycle
// places each week's records on days. Day 1 is the first day of week 0.
export const CYCLE_LENGTH = 90;

/** Where a visitor's world begins: the sixth day of the fifth week. */
export const START_DAY = 34;

const PHASES = [
  { name: 'Vision', from: 1 },
  { name: 'Build', from: 22 },
  { name: 'Test', from: 57 },
  { name: 'Launch', from: 78 },
] as const;

export type Phase = (typeof PHASES)[number]['name'];

/** The engine week a day falls in. */
export const weekOf = (day: number) => Math.floor((day - 1) / 7);

export const firstDayOf = (week: number) => week * 7 + 1;

export const phaseOn = (day: number): Phase =>
  [...PHASES].reverse().find((phase) => day >= phase.from)?.name ?? PHASES[0].name;

/** A stable number from a string (FNV-1a). */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** The day of its week that a record is said on. The same record always lands on the same day. */
export const dayOf = (week: number, key: string) => firstDayOf(week) + (hash(key) % 7);
