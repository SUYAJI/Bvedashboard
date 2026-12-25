// What Blue has waiting for the member: invitations, people who fit what the member said, a
// gathering that suits them, a place that could use them, and someone to vouch for. Each comes
// with what saying yes does, in the engine's terms, and what Blue says once it is done.
import { A } from '../../sim/assumptions.ts';
import { matchesFor } from '../../sim/match.ts';
import { findRequirement } from '../../sim/projects.ts';
import { coworkers } from '../../sim/trust.ts';
import type { Match, World } from '../../sim/types.ts';
import { OPEN, type Permits } from '../ai.ts';
import type { Engine, Step } from '../engine.ts';
import type { FlowStep } from '../flow.ts';
import { rank, sayWhy } from '../intelligence.ts';
import type { Question } from '../synergy.ts';
import { selectGatherings } from './gatherings.ts';
import { memberAgent } from './member.ts';
import { faceOf, type Face } from './people.ts';

export interface Waiting {
  id: string;
  title: string;
  who: Face | null;
  /** What Blue says about it. */
  lines: string[];
  /** Where the agreement stands now, and where a yes takes it. */
  flow: FlowStep;
  signs: FlowStep;
  yes: { label: string; step: Step; said: string };
  /** Declining a proposal is told to the engine. Passing on a suggestion is only remembered. */
  no: { label: string; step: Step | null; said: string };
  /** Blue's answer to "Why me?", from how the match was scored. */
  why: string | null;
  /** What to ask the trace for. */
  trace: string;
  /** The addresses of the Resource Tokens a yes would draw on. */
  tokens: string[];
}

const hours = (n: number) => (n === 1 ? 'one hour' : `${n} hours`);

/** Whether the member has already taken up what a question found. */
export function takenUp(world: World, question: Question): boolean {
  const me = world.player?.personId;
  return world.postings.some(
    (p) =>
      p.ownerId === me &&
      p.kind === 'need' &&
      p.status !== 'open' &&
      (question.id === `q-${p.id}` || p.title === question.text),
  );
}

/** The way a question went, as names with arrows between them. */
export const pathOf = (engine: Engine, question: Question) =>
  [question.asker, ...question.hops.map((hop) => hop.to)].map((id) => faceOf(engine, id).first).join(' → ');

const MOST = 4;

/** How many open asks at places around the cohort suit the member. */
export const selectFits = (engine: Engine) =>
  matchesFor(engine.world, memberAgent(engine).id).projects.filter((match) => !match.gate).length;

export function selectWaiting(
  engine: Engine,
  passed: readonly string[] = [],
  permits: Permits = OPEN,
): Waiting[] {
  const { world } = engine;
  const me = memberAgent(engine).id;
  const matches = matchesFor(world, me);
  const intelligence = rank(engine, me);
  const { free } = intelligence;
  const reasons = (match: Match) => {
    const ranked = intelligence.ranked.find((r) => r.match.id === match.id);
    return ranked ? sayWhy(ranked) : null;
  };
  const tokens = (match: Match) => intelligence.ranked.find((r) => r.match.id === match.id)?.tokens ?? [];
  const items: Waiting[] = [];

  // What a question the member sent round came back with.
  for (const question of permits.offers ? engine.synergy.questions : []) {
    if (question.asker !== me || question.state !== 'answered' || !question.answerer) continue;
    if (takenUp(world, question)) continue;
    const found = faceOf(engine, question.answerer);
    const paid = question.paid.reduce((sum, p) => sum + p.fuel, 0);
    const far = question.hops.length;
    items.push({
      id: `asked-${question.id}`,
      trace: `question:${question.id}`,
      tokens: [],
      title: 'I asked around',
      who: found,
      lines: [
        `I asked around for “${question.text.replace(/[.!?]+$/, '')}”. It went ${pathOf(engine, question)}, and ${found.first} holds ${question.holds}.`,
        `${far === 1 ? 'One hop' : `${far} hops`}, ${question.reached} people reached. ${paid} SynergyFuel went to those who answered and passed it on, and ${question.returned} came back to you.`,
      ],
      flow: 'Request',
      signs: 'Agreement',
      yes: {
        label: `Agree with ${found.first}`,
        step: { type: 'introduce', questionId: question.id },
        said: `Signed by you and ${found.first}. It is due within the week, and credits move from you to ${found.first} when it is done.`,
      },
      no: {
        label: 'Not this one',
        step: null,
        said: 'Understood. The question is closed and nothing else was spent.',
      },
      why: question.rule
        ? `Your pod’s Social DNA allows it. The rule it checked: ${question.rule.goal}.`
        : null,
    });
  }

  // People who fit something the member said in a session.
  for (const match of permits.offers ? [...matches.forMyOffers, ...matches.forMyNeeds] : []) {
    if (match.gate) continue;
    const offering = matches.forMyOffers.includes(match);
    // A match always runs from the member's own posting to somebody else's.
    const mine = world.postings.find((p) => p.id === match.sourceId);
    const theirs = world.postings.find((p) => p.id === match.targetId);
    if (!mine || !theirs || items.some((item) => item.id.endsWith(mine.id))) continue;
    const other = faceOf(engine, theirs.ownerId);
    items.push({
      id: `fit-${mine.id}`,
      trace: `post:${mine.id}`,
      tokens: tokens(match),
      title: 'From what you said',
      who: other,
      lines: [
        `You said “${mine.title.replace(/[.!?]+$/, '')}”. ${other.first} ${offering ? `is asking for ${theirs.title.toLowerCase()}` : `offers ${theirs.title.toLowerCase()}`}.`,
        'I drafted the agreement from what you both said. Nothing is sent until you agree.',
      ],
      flow: 'Offer',
      signs: 'Agreement',
      yes: {
        label: `Agree with ${other.first}`,
        step: {
          type: 'exchange',
          offerId: offering ? mine.id : theirs.id,
          needId: offering ? theirs.id : mine.id,
        },
        said: `Signed by you and ${other.first}. It is due within the week, and the credits move when it is done.`,
      },
      no: {
        label: 'Not this one',
        step: null,
        said: `Understood. What you said stays open for someone else.`,
      },
      why: reasons(match),
    });
  }

  // Invitations and proposals other members have sent.
  for (const proposal of permits.schedule ? world.proposals : []) {
    if (proposal.toId !== me || proposal.status !== 'pending') continue;
    const from = faceOf(engine, proposal.fromId);
    const project = world.projects.find((p) => p.id === proposal.projectId);
    const req =
      project && proposal.requirementId ? findRequirement(project, proposal.requirementId)?.req : undefined;
    const invited = proposal.kind === 'invite' && project && req;
    const amount = Math.min(proposal.amount ?? 2, req ? req.needed - req.committed : 0, free);
    // An invitation to a crew that has since filled, or that the member has no hours for, has lapsed.
    if (proposal.kind === 'invite' && (!invited || amount < 1)) continue;
    const open = (id?: string) => world.postings.some((p) => p.id === id && p.status === 'open');
    if (proposal.kind === 'exchange' && !(open(proposal.offerId) && open(proposal.needId))) continue;
    items.push({
      id: proposal.id,
      trace: `proposal:${proposal.id}`,
      tokens: [],
      title: invited ? `${from.first} invited you` : `${from.first} has a proposal`,
      who: from,
      lines: invited
        ? [
            `${from.first} is asking you to give ${hours(amount)} a week to ${project.name}.`,
            `They need: ${req.label.toLowerCase()}. You have ${hours(free)} a week free, and each one you work earns ${A.creditPerHour} credits.`,
          ]
        : [proposal.reason],
      flow: 'Request',
      signs: 'Agreement',
      yes: {
        label: invited ? 'Join' : 'Agree',
        step: { type: 'respond', proposalId: proposal.id, accept: true },
        said: invited
          ? `You are on the crew at ${project.name}. ${hours(amount)} a week, and ${A.creditPerHour} credits for each one worked.`
          : `Signed by you and ${from.first}. It is due within the week.`,
      },
      no: {
        label: 'Decline',
        step: { type: 'respond', proposalId: proposal.id, accept: false },
        said: `I told ${from.first}. Nothing else changes.`,
      },
      why: invited ? proposal.reason : null,
    });
  }

  // The gathering that suits the member best.
  const gathering = (permits.schedule ? selectGatherings(engine) : [])
    .filter((g) => g.join && g.fit >= 0.6)
    .sort((a, b) => b.fit - a.fit || a.day - b.day)[0];
  const event = gathering && matches.events.find((m) => m.targetId === gathering.id);
  if (gathering?.join && event) {
    items.push({
      id: gathering.id,
      trace: `gathering:${gathering.id}`,
      tokens: tokens(event),
      title: gathering.name,
      who: faceOf(engine, world.events.find((e) => e.id === gathering.id)!.hostId),
      lines: [
        `${gathering.name} is ${gathering.when.toLowerCase()} at ${gathering.where}.`,
        `${gathering.going} of ${gathering.capacity} places are taken.`,
      ],
      flow: 'Intent',
      signs: 'Offer',
      yes: {
        label: 'I’ll be there',
        step: gathering.join,
        said: `You are on the list, ${gathering.when.toLowerCase()}. ${gathering.going + 1} are going now.`,
      },
      no: { label: 'Not this time', step: null, said: 'Understood. I will not bring it up again.' },
      why: reasons(event),
    });
  }

  // A place that could use the member's hours.
  const place = permits.schedule
    ? matches.projects.find((m) => !m.gate && m.score >= 0.55 && free >= 1)
    : undefined;
  const project = place && world.projects.find((p) => p.id === place.targetId);
  const req =
    project && place?.requirementId ? findRequirement(project, place.requirementId)?.req : undefined;
  if (
    place &&
    project &&
    req &&
    req.kind === 'crew' &&
    !items.some((i) => i.lines[0].includes(project.name))
  ) {
    const amount = Math.min(3, free, req.needed - req.committed);
    items.push({
      id: place.id,
      trace: `place:${project.id}`,
      tokens: tokens(place),
      title: 'A place that fits you',
      who: faceOf(engine, project.id),
      lines: [
        `${project.name} needs ${req.label.toLowerCase()}. ${req.committed} of ${req.needed} hours a week are covered.`,
        `You have ${hours(free)} a week free.`,
      ],
      flow: 'Request',
      signs: 'Agreement',
      yes: {
        label: `Give ${hours(amount)} a week`,
        step: { type: 'commit', projectId: project.id, requirementId: req.id, amount },
        said: `You are on the crew at ${project.name}. ${hours(amount)} a week, and ${A.creditPerHour} credits for each one worked.`,
      },
      no: { label: 'Not now', step: null, said: 'Understood. I will look for someone else.' },
      why: reasons(place),
    });
  }

  // Someone the member has worked beside and could vouch for.
  const beside = coworkers(world, me).find(
    (id) => !world.vouches.some((v) => v.fromId === me && v.toId === id),
  );
  if (beside) {
    const person = faceOf(engine, beside);
    items.push({
      id: `vouch-${beside}`,
      trace: `vouch:${beside}`,
      tokens: [],
      title: `${person.first} worked beside you`,
      who: person,
      lines: [
        `You and ${person.first} have worked the same shifts. A vouch from you counts toward how far ${person.first} is trusted.`,
      ],
      flow: 'Task',
      signs: 'Evidence',
      yes: {
        label: `Vouch for ${person.first}`,
        step: { type: 'vouch', personId: beside },
        said: `You vouched for ${person.first}. It is signed and in your pod’s record.`,
      },
      no: { label: 'Not yet', step: null, said: 'Understood. A vouch should be meant.' },
      why: null,
    });
  }

  return items.filter((item) => !passed.includes(item.id)).slice(0, MOST);
}
