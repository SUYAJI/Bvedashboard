// The bucket the member is shown: one project's open funding requirement, how full it is, and how
// much of their own credit they could put in. One credit covers one dollar of it.
import { bal } from '../../sim/accounts.ts';
import { currentRound } from '../../sim/fund.ts';
import { hops } from '../../sim/geo-graph.ts';
import { openPhase } from '../../sim/projects.ts';
import { firstDayOf } from '../cycle.ts';
import type { Project } from '../../sim/types.ts';
import type { Engine, Step } from '../engine.ts';
import { memberAgent } from './member.ts';

const AMOUNTS = [10, 20, 50] as const;

export interface BucketView {
  id: string;
  name: string;
  /** The stage of the project this pays for. */
  purpose: string;
  group: string;
  round: string | null;
  closesInDays: number | null;
  goal: number;
  raised: number;
  funders: number;
  /** Credits the member has put in. */
  backed: number;
  /** The most the member can still put in: their balance, or what the bucket still needs. */
  room: number;
  amounts: Array<{ credits: number; step: Step | null }>;
  /** What to ask the trace for. */
  trace: string;
}

/** The part of a project's open stage that is waiting on money, if it is. */
const askingFor = (project: Project) => {
  const phase = openPhase(project);
  const req = phase?.requirements.find((r) => r.kind === 'funding' && r.committed < r.needed);
  return phase && req ? { project, phase, req } : null;
};

/** The open bucket nearest the member: one they already backed, then the closest neighborhood's. */
export function selectBucket(engine: Engine): BucketView | null {
  const { world } = engine;
  const me = memberAgent(engine).id;
  const hood = world.people.find((p) => p.id === me)!.neighborhoodId;
  const open = world.projects.map(askingFor).filter((bucket) => bucket !== null);
  if (!open.length) return null;
  // Nearest first, and between two as near, the fuller one.
  const rank = ({ project, req }: (typeof open)[number]) =>
    (req.contributors.includes(me) ? 4 : 0) +
    1 / (1 + hops(world, hood, project.neighborhoodId)) +
    (0.1 * req.committed) / req.needed;
  return bucketOf(
    engine,
    open.reduce((best, next) => (rank(next) > rank(best) ? next : best)),
  );
}

/** The bucket of one project, or nothing when its open stage is not waiting on money. */
export function selectBucketFor(engine: Engine, project: Project): BucketView | null {
  const asking = askingFor(project);
  return asking && bucketOf(engine, asking);
}

function bucketOf(
  engine: Engine,
  { project, phase, req }: NonNullable<ReturnType<typeof askingFor>>,
): BucketView {
  const { world, today } = engine;
  const me = memberAgent(engine).id;
  const round = currentRound(world);
  const backed = world.journal
    .filter((e) => e.kind === 'backed' && e.from === me && e.to === project.id)
    .reduce((sum, e) => sum + e.amount, 0);
  const room = Math.max(0, Math.min(Math.floor(bal(world, 'credits', me)), req.needed - req.committed));
  return {
    id: req.id,
    name: project.name,
    purpose: phase.label,
    group: `${world.neighborhoods.find((n) => n.id === project.neighborhoodId)?.name ?? 'Portland'} fund`,
    round: round ? `Round ${round.n}` : null,
    closesInDays: round ? Math.max(0, firstDayOf(round.decidesWeek + 1) - today) : null,
    goal: req.needed,
    raised: Math.round(req.committed),
    funders: req.contributors.length,
    backed,
    room,
    trace: `place:${project.id}`,
    amounts: AMOUNTS.map((credits) => ({
      credits,
      step: credits <= room ? { type: 'back', projectId: project.id, requirementId: req.id, credits } : null,
    })),
  };
}
