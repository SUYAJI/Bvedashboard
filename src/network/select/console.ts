// The console: the cohort and its places as they stand on every week of the cycle, and what lies
// under them that no day-to-day screen shows. The screens move through the days themselves.
import { trustOf } from '../../sim/trust.ts';
import { CYCLE_LENGTH } from '../cycle.ts';
import { rerunWithout, type Engine } from '../engine.ts';
import { cycleOf, LEVELS, type Part, type Week } from '../forecast.ts';
import { hostingOf } from '../holo.ts';
import { memberAgent } from './member.ts';
import { faceOf } from './people.ts';

export type { Part, Week } from '../forecast.ts';

const sum = (list: readonly number[]) => list.reduce((total, n) => total + n, 0);

/** What a run of the cycle came to by its end, for one run to be set beside another. */
const totals = (weeks: readonly Week[]) => ({
  worth: sum(weeks.flatMap((week) => week.moves.map((move) => move.worth))),
  hours: Math.round(sum(weeks.map((week) => sum(week.hours)))),
  meals: sum(weeks.map((week) => week.meals)),
  open: weeks.at(-1)!.places.filter((place) => place.running).length,
});

export function selectConsole(engine: Engine, without: readonly Part[]) {
  const { world, network, synergy } = engine;
  const me = memberAgent(engine).id;
  const cycle = cycleOf(world, engine.gone);
  const pods = world.pods.map((pod) => pod.id);
  const hood = new Map(world.pods.map((pod, i) => [pod.neighborhoodId, i]));
  const other = without.length ? rerunWithout(engine, without) : null;
  const trust = trustOf(world, me);
  const hosted = hostingOf(network);
  return {
    today: engine.today,
    length: CYCLE_LENGTH,
    pods: world.pods.map((pod) => ({
      id: pod.id,
      /** What people call it: "Old Town / Downtown" is Downtown. */
      hood: world.neighborhoods
        .find((n) => n.id === pod.neighborhoodId)!
        .name.split(' / ')
        .at(-1)!,
      steward: pod.stewardId ?? null,
    })),
    people: world.people.map((person) => ({
      ...faceOf(engine, person.id),
      pod: pods.indexOf(person.podId),
      isYou: person.id === me,
    })),
    /** Every place that will stand by the end, those that grow out of another one included. */
    places: cycle.end.projects.map((project) => ({
      id: project.id,
      name: project.name,
      kind: project.initiative,
      pod: hood.get(project.neighborhoodId) ?? 0,
    })),
    weeks: cycle.weeks,
    totals: totals(cycle.weeks),
    without: other && { parts: without, weeks: other, totals: totals(other) },
    you: {
      level: LEVELS.indexOf(trust.level),
      next: trust.next,
      /** The member has given something this cycle, so there is something to take away. */
      gave: engine.steps.some((step) => step.type !== 'next-day'),
    },
    /** The network everything runs on: what is held, by how many, and what it costs. */
    under: {
      agents: network.agents.filter((agent) => agent.kind === 'member').length,
      records: network.expressions.length,
      signed: network.expressions.every((record) => record.proof.signature !== ''),
      links: network.links.length,
      spaces: network.neighbourhoods.length,
      hosts: new Set(hosted.flatMap((space) => space.hosts)).size,
      holofuel: sum(hosted.map((space) => space.perDay)),
      questions: synergy.questions.length,
      answered: synergy.questions.filter((question) => question.state === 'answered').length,
    },
  };
}
