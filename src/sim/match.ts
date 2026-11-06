// Matching: offers to needs, people to project requirements, people to events.
// Every score comes with the factors that produced it, so Blue can explain it.

import type { World, Posting, Person, Project, Requirement, CommunityEvent, Match, MatchFactor, Schedule, Id } from './types.ts';
import { MATCH_WEIGHTS, A } from './assumptions.ts';

const hoodIndex = (w: World) => new Map(w.neighborhoods.map((n) => [n.id, n]));

/** 1 same, 0.7 adjacent, 0.4 two hops, 0.15 elsewhere. */
export function proximity(w: World, a: Id, b: Id): { score: number; hops: number } {
  if (a === b) return { score: 1, hops: 0 };
  const idx = hoodIndex(w);
  const na = idx.get(a);
  if (!na) return { score: 0.15, hops: 9 };
  if (na.adjacent.includes(b)) return { score: A.proximityAdjacent, hops: 1 };
  for (const mid of na.adjacent) {
    const nm = idx.get(mid);
    if (nm?.adjacent.includes(b)) return { score: 0.4, hops: 2 };
  }
  return { score: 0.15, hops: 3 };
}

export function scheduleOverlap(a?: Schedule[], b?: Schedule[]): number {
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

function hoodName(w: World, id: Id) {
  return w.neighborhoods.find((n) => n.id === id)?.name ?? id;
}

export function personName(w: World, id: Id): string {
  return w.people.find((p) => p.id === id)?.name ?? w.orgs.find((o) => o.id === id)?.name ?? 'someone';
}

/** Score an offer against a need. Order matters only for the explanation text. */
export function scorePostings(w: World, offer: Posting, need: Posting): Match | null {
  if (offer.kind !== 'offer' || need.kind !== 'need') return null;
  if (offer.status !== 'open' || need.status !== 'open') return null;
  if (offer.ownerId === need.ownerId) return null;
  const fit = tagFit(offer.tags, need.tags);
  if (offer.category !== need.category && fit.score === 0) return null;
  if (fit.score === 0 && offer.resource !== need.resource) return null;

  const prox = proximity(w, offer.neighborhoodId, need.neighborhoodId);
  const sched = scheduleOverlap(offer.schedule, need.schedule);
  const price = offer.price ?? 0;
  const budget = need.price ?? 0;
  const budgetScore = price === 0 ? 1 : budget >= price ? 1 : Math.max(0, budget / price);
  const qty = Math.min(1, offer.quantity / Math.max(1, need.quantity));

  const factors: MatchFactor[] = [
    { label: 'Fit', weight: MATCH_WEIGHTS.fit, score: Math.max(fit.score, offer.category === need.category ? 0.5 : 0), note: fit.shared.length ? `Shares ${fit.shared.join(', ')}` : 'Same kind of thing, different specifics' },
    { label: 'Nearness', weight: MATCH_WEIGHTS.proximity, score: prox.score, note: prox.hops === 0 ? `Both in ${hoodName(w, need.neighborhoodId)}` : prox.hops === 1 ? `${hoodName(w, offer.neighborhoodId)} is next to ${hoodName(w, need.neighborhoodId)}` : `${hoodName(w, offer.neighborhoodId)} to ${hoodName(w, need.neighborhoodId)}` },
    { label: 'Schedule', weight: MATCH_WEIGHTS.schedule, score: sched, note: sched === 1 ? 'Free at the same times' : sched === 0.5 ? 'Schedule not specified' : 'Different times of the week' },
    { label: 'Budget', weight: MATCH_WEIGHTS.budget, score: budgetScore, note: price === 0 ? 'Offered as a gift or swap' : budget >= price ? `Asking $${price}, budget allows $${budget}` : `Asking $${price}, budget is $${budget}` },
    { label: 'Amount', weight: MATCH_WEIGHTS.quantity, score: qty, note: qty >= 1 ? 'Covers the whole need' : `Covers about ${Math.round(qty * 100)}% of it` },
  ];
  const score = weighted(factors);
  return {
    id: `m-${offer.id}-${need.id}`,
    kind: 'posting',
    score,
    factors,
    targetId: offer.id,
    sourceId: need.id,
    summary: `${offer.title} answers ${need.title.toLowerCase()}`,
  };
}

/** Score a person against one project requirement. */
export function scoreRequirement(w: World, person: Person, project: Project, req: Requirement, freeHours: number): Match | null {
  const remaining = req.needed - req.committed;
  if (remaining <= 0) return null;
  const fit = tagFit([...person.skills, ...person.interests], req.tags);
  const interestFit = person.interests.includes(req.category) || person.interests.includes(project.category) ? 1 : 0;
  // Items and money do not need a skill. Time needs willingness more than skill.
  const fitScore = req.resource === 'skill' ? fit.score : req.resource === 'time' ? Math.max(fit.score, interestFit * 0.8, 0.4) : Math.max(fit.score, interestFit * 0.7, 0.3);
  if (req.resource === 'skill' && fit.score === 0) return null;

  const prox = proximity(w, person.neighborhoodId, project.neighborhoodId);
  const sched = scheduleOverlap(person.schedule, project.schedule);
  const isHours = req.unit === 'hours/week' || req.unit === 'hours';
  const capacity = isHours ? Math.min(1, freeHours / Math.min(remaining, 4)) : 1;

  const factors: MatchFactor[] = [
    { label: 'Fit', weight: MATCH_WEIGHTS.fit, score: fitScore, note: fit.shared.length ? `You bring ${fit.shared.join(', ')}` : interestFit ? `Matches your interest in ${project.category}` : 'No special skill needed' },
    { label: 'Nearness', weight: MATCH_WEIGHTS.proximity, score: prox.score, note: prox.hops === 0 ? `In your neighbourhood, ${hoodName(w, project.neighborhoodId)}` : prox.hops === 1 ? `${hoodName(w, project.neighborhoodId)}, next door to you` : `${hoodName(w, project.neighborhoodId)}, across town` },
    { label: 'Schedule', weight: MATCH_WEIGHTS.schedule, score: sched, note: sched === 1 ? 'Runs when you are free' : 'Runs at times you did not list' },
    { label: 'Capacity', weight: MATCH_WEIGHTS.quantity + MATCH_WEIGHTS.budget, score: capacity, note: isHours ? (freeHours > 0 ? `You have ${freeHours} h/week left to give` : 'You have no hours left this week') : 'Items or money, no hours needed' },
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

export function scoreEvent(w: World, person: Person, ev: CommunityEvent): Match | null {
  if (ev.week < w.week) return null;
  if (ev.attendees.includes(person.id)) return null;
  if (ev.attendees.length >= ev.capacity) return null;
  const space = w.spaces.find((s) => s.id === ev.spaceId)!;
  const fit = tagFit([...person.interests, ...person.skills], ev.tags);
  const prox = proximity(w, person.neighborhoodId, space.neighborhoodId);
  const sched = scheduleOverlap(person.schedule, [ev.schedule]);
  const factors: MatchFactor[] = [
    { label: 'Interest', weight: 0.45, score: Math.max(fit.score, ev.kind === 'listening-session' ? 0.6 : 0.2), note: fit.shared.length ? `About ${fit.shared.join(', ')}` : 'Open to everyone' },
    { label: 'Nearness', weight: 0.3, score: prox.score, note: hoodName(w, space.neighborhoodId) },
    { label: 'Schedule', weight: 0.25, score: sched, note: sched === 1 ? 'When you are free' : 'Outside your usual times' },
  ];
  return { id: `m-${person.id}-${ev.id}`, kind: 'event', score: weighted(factors), factors, targetId: ev.id, summary: ev.name };
}

export function freeHoursFor(w: World, personId: Id): number {
  const person = w.people.find((p) => p.id === personId);
  if (!person) return 0;
  const used = w.commitments
    .filter((c) => c.personId === personId && c.status === 'active' && (c.unit === 'hours/week'))
    .reduce((s, c) => s + c.amount, 0);
  return Math.max(0, person.hoursPerWeek - used);
}

export interface MatchSet {
  /** Other people's offers that answer the player's needs. */
  forMyNeeds: Match[];
  /** Other people's needs that the player's offers could answer. */
  forMyOffers: Match[];
  projects: Match[];
  events: Match[];
}

export function matchesFor(w: World, personId: Id): MatchSet {
  const person = w.people.find((p) => p.id === personId);
  if (!person) return { forMyNeeds: [], forMyOffers: [], projects: [], events: [] };
  const mine = w.postings.filter((p) => p.ownerId === personId && p.status === 'open');
  const others = w.postings.filter((p) => p.ownerId !== personId && p.status === 'open');

  const forMyNeeds: Match[] = [];
  for (const need of mine.filter((p) => p.kind === 'need')) {
    for (const offer of others.filter((p) => p.kind === 'offer')) {
      const m = scorePostings(w, offer, need);
      if (m && m.score >= 0.35) forMyNeeds.push(m);
    }
  }
  const forMyOffers: Match[] = [];
  for (const offer of mine.filter((p) => p.kind === 'offer')) {
    for (const need of others.filter((p) => p.kind === 'need')) {
      const m = scorePostings(w, offer, need);
      if (m && m.score >= 0.35) forMyOffers.push({ ...m, targetId: need.id, sourceId: offer.id, summary: `${personName(w, need.ownerId)} needs ${need.title.toLowerCase()}` });
    }
  }
  const free = freeHoursFor(w, personId);
  const projects: Match[] = [];
  for (const pj of w.projects) {
    if (pj.stage === 'delivered') continue;
    for (const req of pj.requirements) {
      if (req.contributors.includes(personId)) continue;
      const m = scoreRequirement(w, person, pj, req, free);
      if (m) projects.push(m);
    }
  }
  const events: Match[] = [];
  for (const ev of w.events) {
    const m = scoreEvent(w, person, ev);
    if (m && m.score >= 0.3) events.push(m);
  }
  const byScore = (a: Match, b: Match) => b.score - a.score;
  // Best requirement per project first, so the top of the list spans different projects.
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
  };
}

/** All open offer/need pairs on the board, best first. Used by the Exchange page and by the tick. */
export function boardMatches(w: World, minScore = 0.45): Match[] {
  const out: Match[] = [];
  const offers = w.postings.filter((p) => p.kind === 'offer' && p.status === 'open');
  const needs = w.postings.filter((p) => p.kind === 'need' && p.status === 'open');
  for (const need of needs) for (const offer of offers) {
    const m = scorePostings(w, offer, need);
    if (m && m.score >= minScore) out.push(m);
  }
  return out.sort((a, b) => b.score - a.score);
}
