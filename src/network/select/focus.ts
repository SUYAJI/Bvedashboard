// The member's own cycle: what they are working toward, what this week holds, and the hours they
// have promised out of the ones they have. All of it is read from their agreements.
import { bal } from '../../sim/accounts.ts';
import { A } from '../../sim/assumptions.ts';
import { freeHoursFor, totalHoursFor } from '../../sim/match.ts';
import { firstDayOf, weekOf } from '../cycle.ts';
import type { Engine, Step } from '../engine.ts';
import { selectGatherings } from './gatherings.ts';
import { memberAgent } from './member.ts';
import { faceOf, type Face } from './people.ts';

interface Task {
  id: string;
  what: string;
  /** The other person, or the place. */
  who: Face;
  /** Where to go to see more of it. */
  to: string | null;
  hours: number | null;
  /** Credits it brings in, or costs when it is less than nothing. */
  credits: number;
  /** Which of the seven days of this week it is on, 0 to 6, or null for any day of it. */
  day: number | null;
  /** Handing the hours back. */
  undo: Step | null;
  trace: string;
}

export function selectFocus(engine: Engine) {
  const { world, today } = engine;
  const me = memberAgent(engine).id;
  const first = firstDayOf(weekOf(today));
  const tasks: Task[] = [];

  for (const g of selectGatherings(engine)) {
    if (!g.mine || g.day >= first + 7) continue;
    const event = world.events.find((e) => e.id === g.id)!;
    tasks.push({
      id: g.id,
      what: g.name,
      who: faceOf(engine, event.hostId),
      to: event.projectId ? `/projects/${event.projectId}` : null,
      hours: null,
      credits: 0,
      day: g.day - first,
      undo: null,
      trace: `gathering:${g.id}`,
    });
  }
  for (const a of world.agreements) {
    if (a.status !== 'agreed' || (a.providerId !== me && a.receiverId !== me)) continue;
    const giving = a.providerId === me;
    const other = giving ? a.receiverId : a.providerId;
    const inHours = a.unit === 'hours' || a.unit === 'hours/week';
    tasks.push({
      id: a.id,
      what: world.postings.find((p) => p.id === a.needId)?.title ?? 'An agreement',
      who: faceOf(engine, other),
      to: `/people/${other}`,
      hours: inHours ? a.quantity : null,
      credits: inHours ? a.quantity * A.creditPerHour * (giving ? 1 : -1) : 0,
      day: null,
      undo: null,
      trace: `post:${a.needId}`,
    });
  }
  for (const c of world.commitments) {
    if (c.personId !== me || c.status !== 'active' || c.unit !== 'hours/week') continue;
    const place = world.projects.find((p) => p.id === c.projectId);
    if (!place) continue;
    tasks.push({
      id: c.id,
      what: place.name,
      who: faceOf(engine, place.id),
      to: `/projects/${place.id}`,
      hours: c.amount,
      credits: c.amount * A.creditPerHour,
      day: null,
      undo: { type: 'withdraw', commitmentId: c.id },
      trace: `place:${place.id}`,
    });
  }

  const total = totalHoursFor(world, me);
  const worked = world.journal
    .filter((e) => e.cat === 'credits' && e.to === me)
    .reduce((sum, e) => sum + e.amount, 0);
  return {
    today: today - first,
    tasks,
    hours: { total, promised: total - freeHoursFor(world, me) },
    goal: world.player?.project?.title ?? null,
    wants: world.postings
      .filter((p) => p.ownerId === me && p.kind === 'need' && p.status === 'open')
      .map((p) => ({ id: p.id, title: p.title, trace: `post:${p.id}` })),
    earned: Math.round(worked),
    balance: Math.round(bal(world, 'credits', me)),
    /** Gatherings later in the cycle the member has said yes to. */
    later: selectGatherings(engine)
      .filter((g) => g.mine && g.day >= first + 7)
      .map((g) => ({ id: g.id, name: g.name, when: g.when, where: g.where })),
  };
}
