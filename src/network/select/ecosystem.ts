// The cohort in numbers: how much has circulated, how much of it crossed between pods, and how
// many agreements were kept.
import { circulation } from '../../sim/metrics.ts';
import type { World } from '../../sim/types.ts';
import { COHORT } from '../draft.ts';
import type { Engine } from '../engine.ts';
import { syncOn } from '../neighbourhood.ts';
import { agentByDid } from '../network.ts';

export interface Ecosystem {
  pods: number;
  members: number;
  /** Members whose copy of the cohort is up to date today. */
  inStep: number;
  /** Dollars of value that have moved between neighbours this cycle. */
  circulation: number;
  /** Percent change in the last whole week against the one before. */
  growth: number;
  /** Percent of agreements made between people in different pods. */
  cooperation: number;
  /** Percent of agreements that came due and were kept. */
  agreementsKept: number;
  /** Value circulated in each week of the cycle so far. */
  weekly: number[];
  agreements: number;
  building: number;
  offers: number;
  needs: number;
}

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function podOf(world: World, id: string) {
  return world.people.find((p) => p.id === id)?.podId;
}

export function selectEcosystem(engine: Engine): Ecosystem {
  const { world, network, today } = engine;
  const moved = circulation(world);
  const weekly = moved.series.map((week) => Math.round(week.value));
  const [before = 0, last = 0] = weekly.slice(0, world.week).slice(-2);
  const between = world.agreements.filter((a) => {
    const [from, to] = [podOf(world, a.providerId), podOf(world, a.receiverId)];
    return from && to && from !== to;
  });
  const due = world.agreements.filter((a) => a.status !== 'agreed');
  const cohort = network.neighbourhoods.find((n) => n.id === COHORT)!;
  const people = cohort.members.filter((did) => agentByDid(network, did)?.kind === 'member');
  return {
    pods: network.neighbourhoods.filter((n) => n.scale === 'pod').length,
    members: world.people.length,
    inStep: syncOn({ ...cohort, members: people }, today).peers,
    circulation: Math.round(moved.totalValue),
    growth: before > 0 ? Math.round(((last - before) / before) * 100) : 0,
    agreements: world.agreements.length,
    /** Places still being built, and what people are offering and asking for now. */
    building: world.projects.filter((p) => p.stage === 'building').length,
    offers: world.postings.filter((p) => p.kind === 'offer' && p.status === 'open').length,
    needs: world.postings.filter((p) => p.kind === 'need' && p.status === 'open').length,
    cooperation: percent(between.length, world.agreements.length),
    agreementsKept: percent(due.filter((a) => a.status === 'completed').length, due.length),
    weekly,
  };
}
