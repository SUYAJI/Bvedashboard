// What the cycle has come to by a given day, for the words beside the stage.
import type { Page } from '../../show/live.ts';
import { LENGTH } from './time.ts';

export type ConsoleData = Page<'console'>;
export type Week = ConsoleData['weeks'][number];
type Kind = Week['moves'][number]['kind'];

export const KINDS: ReadonlyArray<{ id: Kind; label: string }> = [
  { id: 'time', label: 'Time' },
  { id: 'goods', label: 'Goods' },
  { id: 'money', label: 'Money' },
  { id: 'room', label: 'Rooms' },
];

export const weekOn = (weeks: readonly Week[], day: number) =>
  weeks[Math.min(weeks.length - 1, Math.floor((day - 1) / 7))];

/** The day a place opened, or null if it has not by the end. */
export function openedOn(weeks: readonly Week[], placeId: string): number | null {
  const week = weeks.find((w) => w.places.some((place) => place.id === placeId && place.running));
  return week ? week.week * 7 + 1 : null;
}

export interface SoFar {
  worth: number;
  byKind: Record<Kind, number>;
  hours: number;
  meals: number;
  open: number;
  building: number;
  /** People who gave time in the week being shown. */
  busy: number;
  sent: number;
}

export function soFar(weeks: readonly Week[], day: number): SoFar {
  const now = weekOn(weeks, day);
  const byKind = { time: 0, goods: 0, money: 0, room: 0 };
  let hours = 0;
  let meals = 0;
  let sent = 0;
  for (const week of weeks) {
    if (week.week > now.week) break;
    // The week being shown counts for as much of it as has gone by.
    // The last week of the cycle is a day short.
    const part = week === now ? (((day - 1) % 7) + 1) / Math.min(7, LENGTH - week.week * 7) : 1;
    hours += week.hours.reduce((sum, n) => sum + n, 0) * part;
    meals += week.meals * part;
    sent += week.granted.reduce((sum, grant) => sum + grant.dollars, 0);
    for (const move of week.moves) if (move.day <= day) byKind[move.kind] += move.worth;
  }
  return {
    worth: byKind.time + byKind.goods + byKind.money + byKind.room,
    byKind,
    hours: Math.round(hours),
    meals: Math.round(meals),
    open: now.places.filter((place) => place.running).length,
    building: now.places.filter((place) => !place.running && place.built < 1).length,
    busy: now.hours.filter((n) => n > 0).length,
    sent,
  };
}

/** Places in the order they open, with the day each does. */
export const openings = (data: ConsoleData, weeks: readonly Week[]) =>
  data.places
    .flatMap((place) => {
      const day = openedOn(weeks, place.id);
      return day === null ? [] : [{ ...place, day }];
    })
    .sort((a, b) => a.day - b.day);

export const dollars = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
export const count = (n: number) => Math.round(n).toLocaleString('en-US');
