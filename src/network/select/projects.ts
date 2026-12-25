// The places the cohort is building and running: how far each has come, the hands and things it is
// waiting for, and what the member can do there today.
import { A } from '../../sim/assumptions.ts';
import { redeemBlock } from '../../sim/economy.ts';
import { fmtItem, ITEMS } from '../../sim/items.ts';
import { freeHoursFor, stockOf } from '../../sim/match.ts';
import { buildProgress, openPhase, openRequirements, phaseProgress } from '../../sim/projects.ts';
import type { Id, Project, Requirement } from '../../sim/types.ts';
import type { Engine, Step } from '../engine.ts';
import { rank, type Ranked } from '../intelligence.ts';
import { selectBucketFor } from './bucket.ts';
import { selectGatherings } from './gatherings.ts';
import { memberAgent } from './member.ts';
import { faceOf, type Face } from './people.ts';

/** Hours a member can promise one place at a time. */
const MOST_HOURS = 3;

/** What the member brings to a job, in the engine's words: "You bring organizing, hosting". */
const bringing = (ranked: Ranked) => ranked.reasons.find((reason) => reason.label === 'Fit')?.note ?? null;

const hoodOf = (engine: Engine, project: Project) =>
  engine.world.neighborhoods.find((n) => n.id === project.neighborhoodId)?.name ?? '';

/** Hours a week still open at a place, over every job it has open now. */
const openHours = (project: Project) =>
  openRequirements(project)
    .filter(({ req }) => req.kind === 'crew')
    .reduce((sum, { req }) => sum + Math.max(0, req.needed - req.committed), 0);

export function selectProjects(engine: Engine) {
  const { world } = engine;
  const me = memberAgent(engine).id;
  const fits = rank(engine, me).ranked.filter((r) => r.kind === 'place' && !r.match.gate);
  const best = fits.reduce<(typeof fits)[number] | undefined>(
    (top, next) => (!top || next.score > top.score ? next : top),
    undefined,
  );
  return {
    places: world.projects.map((project) => {
      const phase = openPhase(project);
      const crew = new Set(
        openRequirements(project).flatMap(({ req }) => (req.kind === 'crew' ? req.contributors : [])),
      );
      return {
        id: project.id,
        name: project.name,
        hood: hoodOf(engine, project),
        summary: project.summary,
        running: project.stage === 'operating',
        done: project.stage === 'complete',
        built: buildProgress(project),
        phase: phase?.label ?? null,
        open: openHours(project),
        crew: [...crew].map((id) => faceOf(engine, id)),
        yours: crew.has(me),
        /** The place Blue would send the member to first. */
        best: project.id === best?.match.targetId,
      };
    }),
  };
}

export interface Seat {
  id: Id;
  label: string;
  needed: number;
  committed: number;
  people: Face[];
  /** Work for once it is open, which can be signed up for ahead of time. */
  ahead: boolean;
  yours: number;
  /** The most the member could promise it now. */
  most: number;
  why: string | null;
}

export function selectProject(engine: Engine, id: Id) {
  const { world } = engine;
  const project = world.projects.find((p) => p.id === id);
  if (!project) return null;
  const me = memberAgent(engine).id;
  const free = freeHoursFor(world, me);
  const ranked = rank(engine, me).ranked.filter((r) => r.kind === 'place' && r.match.targetId === id);
  const org = world.orgs.find((o) => o.id === project.orgId);
  const space = world.spaces.find((s) => s.id === project.spaceId);
  const running = project.stage === 'operating';

  const promised = world.commitments.filter(
    (c) => c.projectId === id && c.personId === me && c.status === 'active' && c.unit === 'hours/week',
  );
  const seat = ({ req, ops }: { req: Requirement; ops: boolean }): Seat => {
    const why = ranked.find((r) => r.match.requirementId === req.id);
    const yours = promised.filter((c) => c.requirementId === req.id).reduce((sum, c) => sum + c.amount, 0);
    return {
      id: req.id,
      label: req.label,
      needed: req.needed,
      committed: Math.min(req.needed, req.committed),
      people: req.contributors
        .filter((p) => world.people.some((x) => x.id === p))
        .map((p) => faceOf(engine, p)),
      ahead: ops && !running,
      yours,
      most: Math.min(MOST_HOURS, free, req.needed - req.committed),
      why: why ? bringing(why) : null,
    };
  };
  const open = openRequirements(project);

  return {
    id,
    name: project.name,
    hood: hoodOf(engine, project),
    summary: project.summary,
    story: project.story,
    org: org ? { name: org.name, mission: org.mission } : null,
    space: space?.name ?? '',
    running,
    built: buildProgress(project),
    phases: project.phases.map((phase) => ({
      id: phase.id,
      label: phase.label,
      state: phase.status,
      progress: phase.status === 'done' ? 1 : phase.status === 'open' ? phaseProgress(phase) : 0,
    })),
    seats: open.filter(({ req }) => req.kind === 'crew').map(seat),
    items: open
      .filter(({ req }) => req.kind === 'item' && req.committed < req.needed)
      .map(({ req }) => {
        const have = stockOf(world, me, req.item!);
        const give = Math.min(have, req.needed - req.committed);
        return {
          id: req.id,
          label: ITEMS[req.item!].label,
          needed: req.needed,
          committed: req.committed,
          give:
            give > 0
              ? {
                  label: fmtItem(req.item!, give),
                  step: { type: 'commit', projectId: id, requirementId: req.id, amount: give } satisfies Step,
                }
              : null,
        };
      }),
    bucket: selectBucketFor(engine, project),
    /** What it gives once it is open: "90 meals a week". */
    makes: `${project.operation.capacity} ${project.operation.label.toLowerCase()}${project.operation.housing ? '' : ' a week'}`,
    offers: (project.operation.offers ?? []).map((offer) => {
      const blocked = redeemBlock(world, me, project, offer) ?? undefined;
      return {
        key: offer.key,
        label: offer.label,
        detail: offer.detail,
        credits: offer.credits,
        blocked: running ? blocked : 'Once it is open',
        step: blocked ? null : ({ type: 'redeem', projectId: id, offerKey: offer.key } satisfies Step),
      };
    }),
    promised: promised.map((c) => ({ id: c.id, hours: c.amount })),
    gatherings: selectGatherings(engine).filter(
      (g) => world.events.find((e) => e.id === g.id)?.spaceId === project.spaceId,
    ),
    free,
    pays: A.creditPerHour,
    trace: `place:${id}`,
  };
}
