// One line for each portal: what is behind it right now.
import type { Engine } from '../engine.ts';
import { memberAgent } from './member.ts';
import { creditsEach } from './postings.ts';
import { selectWeek } from './blue.ts';
import { canSeePosting } from '../../sim/visibility.ts';

export type PortalId =
  'learn' | 'connections' | 'networks' | 'creator' | 'resources' | 'projects' | 'marketplace' | 'focus';

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function selectPortals(engine: Engine): Record<PortalId, string> {
  const { world } = engine;
  const me = memberAgent(engine).id;
  const mine = world.people.find((p) => p.id === me)!;
  const met = world.player?.met?.length ?? 0;
  const offers = world.postings.filter(
    (p) =>
      p.kind === 'offer' &&
      p.status === 'open' &&
      p.ownerId !== me &&
      canSeePosting(world, p, me) &&
      creditsEach(world, p) !== null,
  ).length;
  const asks = world.postings.filter(
    (p) => p.kind === 'need' && p.status === 'open' && p.ownerId !== me && canSeePosting(world, p, me),
  ).length;
  const building = world.projects.filter((p) => p.stage === 'building').length;
  const week = selectWeek(engine).length;
  return {
    learn: 'A session is live',
    connections: met
      ? `${met} met so far`
      : `${count(world.people.filter((p) => p.podId === mine.podId).length - 1, 'person', 'people')} in your pod`,
    networks: `${count(world.pods.length, 'pod')} in Portland`,
    creator: `${count(asks, 'person', 'people')} asking`,
    resources: `${count(world.people.length, 'person', 'people')} sharing`,
    projects: `${count(building, 'place')} being built`,
    marketplace: `${count(offers, 'offer')} open`,
    focus: week ? `${count(week, 'thing')} on your week` : 'Your week is open',
  };
}
