// What Blue can tell the member when asked: what is on their week, who they could meet, and what
// they could set in motion. Every figure is counted from the world.
import { A } from '../../sim/assumptions.ts';
import { allRequirements } from '../../sim/projects.ts';
import type { RoleId } from '../../sim/roles.ts';
import type { Engine } from '../engine.ts';
import { selectGatherings } from './gatherings.ts';
import { memberAgent } from './member.ts';
import { faceOf, type Face } from './people.ts';

export interface WeekRow {
  when: string;
  what: string;
}

/** What the member has said yes to and has not happened yet. */
export function selectWeek(engine: Engine): WeekRow[] {
  const { world } = engine;
  const me = memberAgent(engine).id;
  const rows: WeekRow[] = selectGatherings(engine)
    .filter((g) => g.mine)
    .map((g) => ({ when: g.when, what: `${g.name} at ${g.where}` }));
  for (const c of world.commitments) {
    if (c.personId !== me || c.status !== 'active') continue;
    const project = world.projects.find((p) => p.id === c.projectId);
    if (project)
      rows.push({
        when: 'Each week',
        what: `${c.amount} hours at ${project.name}, ${c.amount * A.creditPerHour} credits`,
      });
  }
  for (const a of world.agreements) {
    if (a.status !== 'agreed' || (a.providerId !== me && a.receiverId !== me)) continue;
    const other = faceOf(engine, a.providerId === me ? a.receiverId : a.providerId).first;
    const offer = world.postings.find((p) => p.id === a.offerId);
    rows.push({ when: 'This week', what: `${offer?.title ?? 'An agreement'} with ${other}` });
  }
  return rows;
}

export interface Introduction {
  who: Face;
  role: RoleId;
  hood: string;
  /** The skill they hold that nobody in the member's pod does. */
  holds: string;
}

/** People in other pods who hold a skill the member's pod lacks and share one of the member's interests. */
export function selectIntroductions(engine: Engine, most = 2): Introduction[] {
  const { world } = engine;
  const me = world.people.find((p) => p.id === memberAgent(engine).id)!;
  const inPod = new Set(world.people.filter((p) => p.podId === me.podId).flatMap((p) => p.skills));
  return world.people
    .filter((p) => p.podId !== me.podId && p.interests.some((i) => me.interests.includes(i)))
    .map((p) => ({ person: p, missing: p.skills.filter((skill) => !inPod.has(skill)) }))
    .filter(({ missing }) => missing.length > 0)
    .sort((a, b) => b.missing.length - a.missing.length || (a.person.id < b.person.id ? -1 : 1))
    .slice(0, most)
    .map(({ person, missing }) => ({
      who: faceOf(engine, person.id),
      role: person.role,
      hood: world.neighborhoods.find((n) => n.id === person.neighborhoodId)?.name ?? '',
      holds: missing[0],
    }));
}

export interface Idea {
  id: string;
  title: string;
  why: string;
}

/** The pair with the highest count among every pair of keys, or nothing when no pair has any. */
function busiestPair(pairs: Array<[string, string]>): { pair: [string, string]; count: number } | null {
  const counts = new Map<string, number>();
  for (const [a, b] of pairs) {
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const best = [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  return best ? { pair: best[0].split('|') as [string, string], count: best[1] } : null;
}

/** Three things the member could start, each resting on something counted in the world. */
export function selectIdeas(engine: Engine): Idea[] {
  const { world } = engine;
  const me = world.people.find((p) => p.id === memberAgent(engine).id)!;
  const ideas: Idea[] = [];

  const asked = me.skills
    .map((skill) => ({
      skill,
      n: world.postings.filter((p) => p.kind === 'need' && p.status === 'open' && p.tags.includes(skill))
        .length,
    }))
    .sort((a, b) => b.n - a.n)[0];
  if (asked)
    ideas.push({
      id: 'own',
      title: 'Put your own have to work',
      why:
        asked.n > 0
          ? `You hold ${asked.skill}. ${asked.n} open ${asked.n === 1 ? 'request asks' : 'requests ask'} for it.`
          : `You hold ${asked.skill}, and nobody has asked for it yet. Offer it and I will watch for a fit.`,
    });

  const hoodOf = (id: string) => world.people.find((p) => p.id === id)?.neighborhoodId;
  const trading = busiestPair(
    world.agreements.flatMap((a): Array<[string, string]> => {
      const [from, to] = [hoodOf(a.providerId), hoodOf(a.receiverId)];
      return from && to && from !== to ? [[from, to]] : [];
    }),
  );
  if (trading) {
    const [a, b] = trading.pair.map((id) => world.neighborhoods.find((n) => n.id === id)?.name ?? id);
    ideas.push({
      id: 'circle',
      title: 'Start a Cooperation Circle',
      why: `One hour a week where two pods trade haves. ${a} and ${b} already trade the most: ${trading.count} ${trading.count === 1 ? 'agreement' : 'agreements'} this cycle.`,
    });
  }

  const crews = world.projects.map((project) => ({
    project,
    crew: new Set(allRequirements(project).flatMap((req) => (req.kind === 'crew' ? req.contributors : []))),
  }));
  const sharing = busiestPair(
    crews.flatMap((a, i) =>
      crews
        .slice(i + 1)
        .flatMap((b) =>
          [...a.crew]
            .filter((id) => b.crew.has(id))
            .map((): [string, string] => [a.project.id, b.project.id]),
        ),
    ),
  );
  if (sharing) {
    const [a, b] = sharing.pair.map((id) => world.projects.find((p) => p.id === id)?.name ?? id);
    ideas.push({
      id: 'pilot',
      title: `Run a credit pilot between ${a} and ${b}`,
      why: `They already share ${sharing.count} crew ${sharing.count === 1 ? 'member' : 'members'}, so credits would circulate from day one.`,
    });
  }
  return ideas;
}
