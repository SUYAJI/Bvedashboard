// What is coming up in the cycle: sessions, workshops and work parties the member can go to.
import { matchesFor } from '../../sim/match.ts';
import type { CommunityEvent, EventKind } from '../../sim/types.ts';
import { firstDayOf, hash } from '../cycle.ts';
import type { Engine, Step } from '../engine.ts';
import { memberAgent } from './member.ts';

const KIND: Record<EventKind, string> = {
  workshop: 'Workshop',
  'open-kitchen': 'Open Kitchen',
  'listening-session': 'Session',
  'work-party': 'Work party',
  'repair-cafe': 'Repair café',
  class: 'Class',
  gathering: 'Gathering',
};

/** The part of the day each kind of slot falls in, as it reads after "this" or "tomorrow". */
const PART: Record<CommunityEvent['schedule'], string> = {
  'weekday-day': 'morning',
  'weekday-eve': 'evening',
  weekend: 'afternoon',
};

/** The day of the cycle an event falls on: the last two days of its week for a weekend, else the first five. */
const eventDay = (event: CommunityEvent) =>
  firstDayOf(event.week) + (event.schedule === 'weekend' ? 5 + (hash(event.id) % 2) : hash(event.id) % 5);

/**
 * How far off something is, in words: "This evening", "Tomorrow afternoon", "In 3 days". The number
 * keeps to its word when a line breaks.
 */
function whenFrom(today: number, day: number, part: string): string {
  const away = day - today;
  return away <= 0 ? `This ${part}` : away === 1 ? `Tomorrow ${part}` : `In ${away}\u00a0days`;
}

export interface Gathering {
  id: string;
  kind: string;
  name: string;
  where: string;
  day: number;
  when: string;
  going: number;
  capacity: number;
  mine: boolean;
  /** How well it suits the member, 0 to 1. */
  fit: number;
  join: Step | null;
}

/** Everything still to come, soonest first. */
export function selectGatherings(engine: Engine): Gathering[] {
  const { world, today } = engine;
  const me = memberAgent(engine).id;
  const fit = new Map(matchesFor(world, me).events.map((match) => [match.targetId, match.score]));
  return world.events
    .map((event) => ({ event, day: eventDay(event) }))
    .filter(({ event, day }) => day >= today && event.week >= world.week)
    .sort((a, b) => a.day - b.day || (a.event.id < b.event.id ? -1 : 1))
    .map(({ event, day }) => {
      const mine = event.attendees.includes(me);
      const full = event.attendees.length >= event.capacity;
      return {
        id: event.id,
        kind: KIND[event.kind],
        name: event.name,
        where: world.spaces.find((space) => space.id === event.spaceId)?.name ?? '',
        day,
        when: whenFrom(today, day, PART[event.schedule]),
        going: event.attendees.length,
        capacity: event.capacity,
        mine,
        fit: fit.get(event.id) ?? 0,
        join: mine || full ? null : { type: 'join-event', eventId: event.id },
      };
    });
}
