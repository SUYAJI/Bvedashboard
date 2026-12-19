// Helpers over projects: phases, progress, what can be committed to, and the
// state of each zone of a place's plan.

import type { World, Project, Phase, Requirement, Id } from './types.ts';
import { PLANS, type PlanZone } from './world/plans.ts';

export function openPhase(p: Project): Phase | undefined {
  return p.phases.find((ph) => ph.status === 'open');
}

export function phaseIndex(p: Project): number {
  const i = p.phases.findIndex((ph) => ph.status === 'open');
  return i < 0 ? p.phases.length : i;
}

/** Share of a phase done: items, funding and labor weighted equally across what it asks for. */
export function phaseProgress(ph: Phase): number {
  const parts: number[] = [];
  for (const r of ph.requirements)
    if (r.kind !== 'crew') parts.push(Math.min(1, r.committed / Math.max(1, r.needed)));
  if (ph.workNeeded > 0) parts.push(Math.min(1, ph.workDone / ph.workNeeded));
  if (!parts.length) return ph.status === 'done' ? 1 : 0;
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}

/** Overall progress toward opening (0..1). Operating projects return 1. */
export function buildProgress(p: Project): number {
  if (p.stage !== 'building') return 1;
  const total = p.phases.reduce((s, ph) => s + Math.max(1, ph.workNeeded / 10 + ph.requirements.length), 0);
  let done = 0;
  for (const ph of p.phases) {
    const wgt = Math.max(1, ph.workNeeded / 10 + ph.requirements.length);
    done += wgt * (ph.status === 'done' ? 1 : ph.status === 'open' ? phaseProgress(ph) : 0);
  }
  return total ? done / total : 0;
}

/** Requirements someone can commit to right now: the open phase, plus the operating crew (sign up ahead). */
export function openRequirements(p: Project): Array<{ req: Requirement; phase?: Phase; ops: boolean }> {
  if (p.stage === 'complete') return [];
  const out: Array<{ req: Requirement; phase?: Phase; ops: boolean }> = [];
  const ph = openPhase(p);
  if (ph) for (const r of ph.requirements) out.push({ req: r, phase: ph, ops: false });
  for (const r of p.operation.crew) out.push({ req: r, ops: true });
  return out;
}

export function findRequirement(
  p: Project,
  reqId: Id,
): { req: Requirement; phase?: Phase; ops: boolean } | undefined {
  for (const ph of p.phases)
    for (const r of ph.requirements) if (r.id === reqId) return { req: r, phase: ph, ops: false };
  for (const r of p.operation.crew) if (r.id === reqId) return { req: r, ops: true };
  return undefined;
}

export function allRequirements(p: Project): Requirement[] {
  return [...p.phases.flatMap((ph) => ph.requirements), ...p.operation.crew];
}

export function lastOutput(p: Project) {
  return p.output[p.output.length - 1];
}

export function projectsAt(w: World, spaceId: Id): Project[] {
  return w.projects.filter((p) => p.spaceId === spaceId);
}

export type ZoneState = 'unbuilt' | 'building' | 'built' | 'running' | 'short' | 'idle';

export interface ZoneView extends PlanZone {
  state: ZoneState;
  /** 0..1, how well this zone's inputs are covered (crew or supply) when running; build progress when building. */
  level: number;
  people: Id[];
  note: string;
  resident?: Id;
}

/** The state of every zone in a place, derived from its project(s). */
export function zoneViews(w: World, spaceId: Id): ZoneView[] {
  const plan = PLANS[spaceId];
  if (!plan) return [];
  const projects = projectsAt(w, spaceId);
  const p = projects[0];
  return plan.zones.map((z) => {
    const v: ZoneView = { ...z, state: 'built', level: 1, people: [], note: '' };
    if (z.kind === 'water') return { ...v, state: 'built', note: '' };
    if (!p) return { ...v, state: 'idle', level: 0.4 };
    const phase = p.phases.find((ph) => ph.zones.includes(z.id));
    if (phase && phase.status !== 'done') {
      v.state = phase.status === 'open' ? 'building' : 'unbuilt';
      v.level = phase.status === 'open' ? phaseProgress(phase) : 0;
      v.note =
        phase.status === 'open'
          ? `${phase.label}: ${Math.round(phaseProgress(phase) * 100)}%`
          : `Waits for ${phase.label.toLowerCase()}`;
      v.people =
        phase.status === 'open'
          ? [...new Set(phase.requirements.filter((r) => r.kind === 'crew').flatMap((r) => r.contributors))]
          : [];
      return v;
    }
    // Built. If running, how well staffed and supplied is this zone?
    const crew = p.operation.crew.filter((r) => r.zone === z.id);
    const sup = p.operation.supplies.filter((s) => s.zone === z.id);
    v.people = [...new Set(crew.flatMap((r) => r.contributors))];
    if (p.operation.housing && z.bed) {
      const residents = p.residents.filter((r) => r.until === undefined || r.until > w.week);
      const plan2 = plan.zones.filter((x) => x.bed);
      const idx = plan2.findIndex((x) => x.id === z.id);
      const res = residents[idx];
      if (p.stage === 'operating' && res)
        return {
          ...v,
          state: 'running',
          level: 1,
          resident: res.personId,
          people: [res.personId],
          note: 'Lived in',
        };
      return {
        ...v,
        state: p.stage === 'operating' ? 'idle' : 'built',
        level: 0.5,
        note: p.stage === 'operating' ? 'Ready, empty' : 'Ready',
      };
    }
    if (p.stage !== 'operating' && p.stage !== 'paused') {
      const staffed = crew.length
        ? Math.min(1, crew.reduce((s, r) => s + r.committed / r.needed, 0) / crew.length)
        : 1;
      return {
        ...v,
        state: 'built',
        level: staffed,
        note: crew.length ? `Crew signed up: ${Math.round(staffed * 100)}%` : 'Ready',
      };
    }
    const out = lastOutput(p);
    const ratios = [
      ...crew.map((r) => Math.min(1, r.committed / r.needed)),
      ...sup.map((s) => out?.ratios.find((x) => x.key === `supply:${s.item}`)?.ratio ?? 0),
    ];
    if (!ratios.length)
      return { ...v, state: p.stage === 'paused' ? 'idle' : 'running', level: out?.fraction ?? 1, note: '' };
    const lvl = Math.min(...ratios);
    return {
      ...v,
      state: lvl >= 0.75 ? 'running' : 'short',
      level: lvl,
      note: lvl >= 0.75 ? 'Working' : `Short: ${Math.round(lvl * 100)}%`,
    };
  });
}
