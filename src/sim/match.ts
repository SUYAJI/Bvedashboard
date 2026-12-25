// Matching: offers to needs, people to project requirements, people to events.
// Every score comes with the factors that produced it. Visibility and trust
// rules are applied here, so nothing the player is not allowed to see is ranked.

import type {
  World,
  Posting,
  Person,
  Project,
  Requirement,
  CommunityEvent,
  Match,
  MatchFactor,
  Schedule,
  Id,
} from './types.ts';
import { A, MATCH_WEIGHTS } from './assumptions.ts';
import { hops } from './geo-graph.ts';
import { activeEffects, bonusHours, reachBonus } from './effects.ts';
import { openRequirements } from './projects.ts';
import { canSeePosting } from './visibility.ts';
import { postingGate } from './trust.ts';
import { ITEMS } from './items.ts';

function hoodName(w: World, id: Id) {
  return w.neighborhoods.find((n) => n.id === id)?.name ?? id;
}

export function personName(w: World, id: Id): string {
  return (
    w.people.find((p) => p.id === id)?.name ??
    w.orgs.find((o) => o.id === id)?.name ??
    w.projects.find((p) => p.id === id)?.name ??
    'someone'
  );
}

/** 1 same, 0.7 adjacent, 0.4 two hops, 0.15 elsewhere; plus the ride-dispatch bonus when it runs. */
function proximity(w: World, a: Id, b: Id, bonus = 0): { score: number; hops: number } {
  const h = hops(w, a, b);
  const base = h === 0 ? 1 : h === 1 ? 0.7 : h === 2 ? 0.4 : 0.15;
  return { score: Math.min(1, base + (h > 0 ? bonus : 0)), hops: h };
}

function scheduleOverlap(a?: Schedule[], b?: Schedule[]): number {
  if (!a?.length || !b?.length) return 0.5;
  return a.some((s) => b.includes(s)) ? 1 : 0;
}

function tagFit(have: string[], want: string[]): { score: number; shared: string[] } {
  if (!want.length) return { score: 0.5, shared: [] };
  const shared = want.filter((t) => have.includes(t));
  return { score: shared.length / want.length, shared };
}

function weighted(factors: MatchFactor[]): number {
  const total = factors.reduce((s, f) => s + f.weight, 0);
  return Math.round((factors.reduce((s, f) => s + f.weight * f.score, 0) / total) * 1000) / 1000;
}

export function stockOf(w: World, owner: Id, item: keyof typeof ITEMS): number {
  return w.stock[owner]?.[item] ?? 0;
}

export function freeHoursFor(w: World, personId: Id, effects = activeEffects(w)): number {
  const person = w.people.find((p) => p.id === personId);
  if (!person) return 0;
  const used = w.commitments
    .filter((c) => c.personId === personId && c.status === 'active' && c.unit === 'hours/week')
    .reduce((s, c) => s + c.amount, 0);
  return Math.max(0, person.hoursPerWeek + bonusHours(w, person, effects) - used);
}

export function totalHoursFor(w: World, personId: Id, effects = activeEffects(w)): number {
  const person = w.people.find((p) => p.id === personId);
  return person ? person.hoursPerWeek + bonusHours(w, person, effects) : 0;
}

/** Score an offer against a need. */
export function scorePostings(w: World, offer: Posting, need: Posting, bonus = reachBonus(w)): Match | null {
  if (offer.kind !== 'offer' || need.kind !== 'need') return null;
  if (offer.status !== 'open' || need.status !== 'open') return null;
  if (offer.ownerId === need.ownerId) return null;
  const fit = tagFit(offer.tags, need.tags);
  if (offer.category !== need.category && fit.score === 0) return null;
  if (fit.score === 0 && offer.resource !== need.resource) return null;
  if (offer.item && stockOf(w, offer.ownerId, offer.item) <= 0) return null;

  const prox = proximity(w, offer.neighborhoodId, need.neighborhoodId, bonus);
  const sched = scheduleOverlap(offer.schedule, need.schedule);
  const price = offer.price ?? 0;
  const budget = need.price ?? 0;
  const hourly = need.unit === 'hours' || need.unit === 'hours/week';
  const byCredits =
    price > 0 &&
    budget < price &&
    hourly &&
    offer.acceptsCredits === true &&
    w.policy.credits &&
    w.people.some((p) => p.id === need.ownerId) &&
    (w.credits[need.ownerId] ?? 0) - need.quantity >= -10;
  const budgetScore = price === 0 || byCredits ? 1 : budget >= price ? 1 : Math.max(0, budget / price);
  const available = offer.item
    ? Math.min(offer.quantity, stockOf(w, offer.ownerId, offer.item))
    : offer.quantity;
  const qty = Math.min(1, available / Math.max(1, need.quantity));

  const factors: MatchFactor[] = [
    {
      label: 'Fit',
      weight: MATCH_WEIGHTS.fit,
      score: Math.max(fit.score, offer.category === need.category ? 0.5 : 0),
      note: fit.shared.length ? `It is about ${fit.shared.join(', ')}` : 'It is the same kind of thing',
    },
    {
      label: 'Nearness',
      weight: MATCH_WEIGHTS.proximity,
      score: prox.score,
      note:
        prox.hops === 0
          ? `You are both in ${hoodName(w, need.neighborhoodId)}`
          : prox.hops === 1
            ? `${hoodName(w, offer.neighborhoodId)} is next to ${hoodName(w, need.neighborhoodId)}`
            : `It is ${hoodName(w, offer.neighborhoodId)} to ${hoodName(w, need.neighborhoodId)}${bonus ? ', and rides help' : ''}`,
    },
    {
      label: 'Schedule',
      weight: MATCH_WEIGHTS.schedule,
      score: sched,
      note:
        sched === 1
          ? 'You are free at the same times'
          : sched === 0.5
            ? 'You have not both said when you are free'
            : 'You are free at different times',
    },
    {
      label: 'Budget',
      weight: MATCH_WEIGHTS.budget,
      score: budgetScore,
      note:
        price === 0
          ? 'It is a gift or a swap'
          : byCredits
            ? `It costs $${price}, or ${need.quantity * A.creditPerHour} credits, which fits`
            : budget >= price
              ? `It costs $${price} and the budget is $${budget}`
              : `It costs $${price} and the budget is only $${budget}`,
    },
    {
      label: 'Amount',
      weight: MATCH_WEIGHTS.quantity,
      score: qty,
      note: qty >= 1 ? 'It covers the whole need' : `It covers about ${Math.round(qty * 100)}% of it`,
    },
  ];
  const gate = postingGate(w, offer.ownerId, need.ownerId, need) ?? undefined;
  return {
    id: `m-${offer.id}-${need.id}`,
    kind: 'posting',
    score: weighted(factors),
    factors,
    targetId: offer.id,
    sourceId: need.id,
    summary: `${offer.title} for ${need.title.toLowerCase()}`,
    gate,
  };
}

/** Score a person against one project requirement. */
export function scoreRequirement(
  w: World,
  person: Person,
  project: Project,
  req: Requirement,
  freeHours: number,
  bonus = reachBonus(w),
): Match | null {
  const remaining = req.needed - req.committed;
  if (remaining <= 0) return null;
  if (req.contributors.includes(person.id) && req.kind !== 'funding') return null;
  const fit = tagFit([...person.skills, ...person.interests], req.tags);
  const interest =
    person.interests.includes(req.category) || person.interests.includes(project.category) ? 1 : 0;
  let fitScore = 0;
  let capacity = 1;
  let capNote = '';
  let fitNote = '';
  if (req.kind === 'crew') {
    fitScore = fit.score > 0 ? Math.max(fit.score, 0.5) : interest ? 0.35 : 0;
    if (fitScore === 0) return null;
    capacity = Math.min(1, freeHours / Math.min(remaining, 3));
    capNote = freeHours > 0 ? `You have ${freeHours} hours a week free` : 'You have no hours left this week';
    fitNote = fit.shared.length
      ? `You bring ${fit.shared.join(', ')}`
      : `It matches your interest in ${project.category}`;
  } else if (req.kind === 'item') {
    const have = stockOf(w, person.id, req.item!);
    if (have <= 0) return null;
    fitScore = 1;
    capacity = Math.min(1, have / remaining);
    capNote = `You hold ${have} ${ITEMS[req.item!].unit}`;
    fitNote = `You have ${ITEMS[req.item!].label.toLowerCase()} it needs`;
  } else {
    if (person.budget === 'tight') return null;
    fitScore = interest ? 0.8 : 0.4;
    capacity = person.budget === 'comfortable' ? 1 : 0.6;
    capNote = person.budget === 'comfortable' ? 'Your budget has room' : 'A small pledge fits your budget';
    fitNote = interest ? `You care about ${project.category}` : 'Money moves it forward';
  }
  const prox = proximity(w, person.neighborhoodId, project.neighborhoodId, bonus);
  const sched = req.kind === 'crew' ? scheduleOverlap(person.schedule, project.schedule) : 1;
  const factors: MatchFactor[] = [
    { label: 'Fit', weight: MATCH_WEIGHTS.fit, score: fitScore, note: fitNote },
    {
      label: 'Nearness',
      weight: MATCH_WEIGHTS.proximity,
      score: prox.score,
      note:
        prox.hops === 0
          ? `It is in your neighborhood, ${hoodName(w, project.neighborhoodId)}`
          : prox.hops === 1
            ? `${hoodName(w, project.neighborhoodId)} is next door`
            : `${hoodName(w, project.neighborhoodId)} is across town`,
    },
    {
      label: 'Schedule',
      weight: MATCH_WEIGHTS.schedule,
      score: sched,
      note:
        req.kind !== 'crew'
          ? 'It needs no set time'
          : sched === 1
            ? 'It runs when you are free'
            : 'It runs at times you did not list',
    },
    {
      label: 'Capacity',
      weight: MATCH_WEIGHTS.quantity + MATCH_WEIGHTS.budget,
      score: capacity,
      note: capNote,
    },
  ];
  const score = weighted(factors);
  if (score < 0.3) return null;
  return {
    id: `m-${person.id}-${req.id}`,
    kind: 'project',
    score,
    factors,
    targetId: project.id,
    requirementId: req.id,
    summary: `${project.name} needs ${req.label.toLowerCase()}`,
  };
}

function scoreEvent(w: World, person: Person, ev: CommunityEvent): Match | null {
  if (ev.week < w.week) return null;
  if (ev.attendees.includes(person.id) || ev.attendees.length >= ev.capacity) return null;
  const space = w.spaces.find((s) => s.id === ev.spaceId)!;
  const fit = tagFit([...person.interests, ...person.skills], ev.tags);
  const prox = proximity(w, person.neighborhoodId, space.neighborhoodId);
  const sched = scheduleOverlap(person.schedule, [ev.schedule]);
  const factors: MatchFactor[] = [
    {
      label: 'Interest',
      weight: 0.45,
      score: Math.max(fit.score, ev.kind === 'listening-session' ? 0.7 : 0.2),
      note:
        ev.kind === 'listening-session'
          ? 'It is where needs get heard'
          : fit.shared.length
            ? `It is about ${fit.shared.join(', ')}`
            : 'It is open to everyone',
    },
    {
      label: 'Nearness',
      weight: 0.3,
      score: prox.score,
      note: `It is in ${hoodName(w, space.neighborhoodId)}`,
    },
    {
      label: 'Schedule',
      weight: 0.25,
      score: sched,
      note: sched === 1 ? 'It falls when you are free' : 'It is outside your usual times',
    },
  ];
  return {
    id: `m-${person.id}-${ev.id}`,
    kind: 'event',
    score: weighted(factors),
    factors,
    targetId: ev.id,
    summary: ev.name,
  };
}

export interface MatchSet {
  forMyNeeds: Match[];
  forMyOffers: Match[];
  projects: Match[];
  events: Match[];
  hiddenCount: number;
}

export function matchesFor(w: World, personId: Id): MatchSet {
  const person = w.people.find((p) => p.id === personId);
  if (!person) return { forMyNeeds: [], forMyOffers: [], projects: [], events: [], hiddenCount: 0 };
  const bonus = reachBonus(w);
  const mine = w.postings.filter((p) => p.ownerId === personId && p.status === 'open');
  const others = w.postings.filter((p) => p.ownerId !== personId && p.status === 'open');
  const visible = others.filter((p) => canSeePosting(w, p, personId));
  let hiddenCount = 0;

  const forMyNeeds: Match[] = [];
  for (const need of mine.filter((p) => p.kind === 'need')) {
    for (const offer of others.filter((p) => p.kind === 'offer')) {
      const m = scorePostings(w, offer, need, bonus);
      if (!m || m.score < 0.4) continue;
      if (!visible.includes(offer)) {
        hiddenCount++;
        continue;
      }
      forMyNeeds.push(m);
    }
  }
  const forMyOffers: Match[] = [];
  for (const offer of mine.filter((p) => p.kind === 'offer')) {
    for (const need of others.filter((p) => p.kind === 'need')) {
      const m = scorePostings(w, offer, need, bonus);
      if (!m || m.score < 0.4) continue;
      if (!visible.includes(need)) {
        hiddenCount++;
        continue;
      }
      forMyOffers.push({
        ...m,
        targetId: need.id,
        sourceId: offer.id,
        summary: `${personName(w, need.ownerId)} needs ${need.title.toLowerCase()}`,
      });
    }
  }
  const free = freeHoursFor(w, personId);
  const projects: Match[] = [];
  for (const pj of w.projects) {
    for (const { req } of openRequirements(pj)) {
      const m = scoreRequirement(w, person, pj, req, free, bonus);
      if (m) projects.push(m);
    }
  }
  const events: Match[] = [];
  for (const ev of w.events) {
    const m = scoreEvent(w, person, ev);
    if (m && m.score >= 0.3) events.push(m);
  }
  const byScore = (a: Match, b: Match) => b.score - a.score;
  projects.sort(byScore);
  const seen = new Set<Id>();
  const firsts: Match[] = [];
  const rest: Match[] = [];
  for (const m of projects) (seen.has(m.targetId) ? rest : (seen.add(m.targetId), firsts)).push(m);
  return {
    forMyNeeds: forMyNeeds.sort(byScore),
    forMyOffers: forMyOffers.sort(byScore),
    projects: [...firsts, ...rest],
    events: events.sort(byScore),
    hiddenCount,
  };
}

/** Pairings between simulated people that both could see. */
export function boardMatches(w: World, minScore = 0.45): Match[] {
  const out: Match[] = [];
  const bonus = reachBonus(w);
  const offers = w.postings.filter((p) => p.kind === 'offer' && p.status === 'open');
  const needs = w.postings.filter((p) => p.kind === 'need' && p.status === 'open');
  for (const need of needs)
    for (const offer of offers) {
      if (!canSeePosting(w, need, offer.ownerId) && !canSeePosting(w, offer, need.ownerId)) continue;
      const m = scorePostings(w, offer, need, bonus);
      if (m && m.score >= minScore) out.push(m);
    }
  return out.sort((a, b) => b.score - a.score);
}
