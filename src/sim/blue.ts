// Blue: the guide. Four jobs from the 2018 brief: schedule, budget, mentor, match.
// Blue's answers are computed from the world. Nothing is improvised or invented.

import type { World, Match, Id } from './types.ts';
import { matchesFor, freeHoursFor, personName } from './match.ts';
import { readiness } from './world/generate.ts';
import { neighborhoodStats, circulation } from './metrics.ts';
import { CATEGORY_LABEL, SCHEDULE_LABEL } from './world/portland.ts';

export interface BluePrompt {
  id: string;
  label: string;
  job: 'match' | 'schedule' | 'budget' | 'mentor';
}

export interface BlueReply {
  text: string;
  links?: Array<{ label: string; to: string }>;
}

export const BLUE_PROMPTS: BluePrompt[] = [
  { id: 'where-help', label: 'Where could I help this week?', job: 'match' },
  { id: 'who-helps-me', label: 'Who could help with what I need?', job: 'match' },
  { id: 'my-week', label: 'What does my week look like?', job: 'schedule' },
  { id: 'hood-needs', label: 'What does my neighbourhood need most?', job: 'mentor' },
  { id: 'my-impact', label: 'What has my participation added up to?', job: 'budget' },
  { id: 'how-matching', label: 'How do you decide what to show me?', job: 'mentor' },
];

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function blueGreeting(w: World): string {
  const me = w.player && w.people.find((p) => p.id === w.player!.personId);
  if (!me) return 'I’m Blue. I keep track of what people here have and what they need, and I introduce them. Tell me a little about yourself and I’ll show you where you fit.';
  const hood = w.neighborhoods.find((n) => n.id === me.neighborhoodId)!;
  const m = matchesFor(w, me.id);
  return `Hello ${me.name.split(' ')[0]}. It’s week ${w.week + 1} in ${hood.name}. I have ${m.projects.length} places you could help and ${m.forMyNeeds.length + m.forMyOffers.length} exchanges that fit what you listed. Ask me anything below.`;
}

export function blueAnswer(w: World, promptId: string): BlueReply {
  const me = w.player && w.people.find((p) => p.id === w.player!.personId);
  if (!me) return { text: 'Arrive first, and I’ll have something to say.', links: [{ label: 'Arrive', to: '/arrive' }] };
  const m = matchesFor(w, me.id);
  switch (promptId) {
    case 'where-help': {
      const top = m.projects.slice(0, 3);
      if (!top.length) return { text: 'Right now nothing on the board needs what you listed, which is rare. Add another skill to your blueprint, or wait a week and new needs will come in.', links: [{ label: 'Edit blueprint', to: '/you' }] };
      const lines = top.map((t) => {
        const pj = w.projects.find((p) => p.id === t.targetId)!;
        const req = pj.requirements.find((r) => r.id === t.requirementId)!;
        return `${pj.name} needs ${req.label.toLowerCase()} (${req.needed - req.committed} ${req.unit} still open, ${pct(readiness(pj))} ready). ${t.factors[0].note}.`;
      });
      return { text: `Three places, best fit first.\n\n${lines.join('\n\n')}\n\nYou have ${freeHoursFor(w, me.id)} hours a week unspoken for.`, links: [...new Map(top.map((t) => [t.targetId, { label: w.projects.find((p) => p.id === t.targetId)!.name, to: `/projects/${t.targetId}` }])).values()] };
    }
    case 'who-helps-me': {
      const needs = w.postings.filter((p) => p.ownerId === me.id && p.kind === 'need' && p.status === 'open');
      if (!needs.length) return { text: 'You haven’t asked for anything yet. The network works both ways; the people here would rather know.', links: [{ label: 'Post a need', to: '/exchange?new=need' }] };
      const top = m.forMyNeeds.slice(0, 3);
      if (!top.length) return { text: `Nobody has posted an offer that fits ${needs.map((n) => `"${n.title}"`).join(' or ')} yet. I’ll flag it at Thursday’s listening session; needs raised there usually find someone within a few weeks.` };
      const lines = top.map((t) => {
        const offer = w.postings.find((p) => p.id === t.targetId)!;
        return `${personName(w, offer.ownerId)} offers ${offer.title.toLowerCase()}. ${t.factors[0].note}; ${t.factors[1].note.toLowerCase()}. ${offer.price ? `Asking $${offer.price}.` : 'A gift or swap.'}`;
      });
      return { text: lines.join('\n\n'), links: [{ label: 'See the exchange board', to: '/exchange' }] };
    }
    case 'my-week': {
      const commits = w.commitments.filter((c) => c.personId === me.id && c.status === 'active');
      const events = w.events.filter((e) => e.attendees.includes(me.id) && e.week >= w.week);
      const parts: string[] = [];
      if (commits.length) parts.push(`Commitments: ${commits.map((c) => { const pj = w.projects.find((p) => p.id === c.projectId)!; return `${c.amount} ${c.unit} to ${pj.name} (${pj.schedule.map((s) => SCHEDULE_LABEL[s].toLowerCase()).join(' or ')})`; }).join('; ')}.`);
      if (events.length) parts.push(`Events: ${events.map((e) => `${e.name}, ${e.week === w.week ? 'this week' : `week ${e.week + 1}`}, ${SCHEDULE_LABEL[e.schedule].toLowerCase()}`).join('; ')}.`);
      parts.push(`You told me you’re free ${me.schedule.map((s) => SCHEDULE_LABEL[s].toLowerCase()).join(' and ')}, about ${me.hoursPerWeek} hours a week. ${freeHoursFor(w, me.id)} of those are still open.`);
      return { text: parts.join('\n\n') };
    }
    case 'hood-needs': {
      const stats = neighborhoodStats(w).find((s) => s.id === me.neighborhoodId)!;
      const cats = Object.entries(stats.needsByCategory).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const pjs = w.projects.filter((p) => p.neighborhoodId === me.neighborhoodId && p.stage !== 'delivered');
      const weakest = pjs.sort((a, b) => readiness(a) - readiness(b))[0];
      const text = [
        `${stats.name}: ${stats.openNeeds} open needs, ${stats.openOffers} open offers, ${pct(stats.participation)} of people taking part in something.`,
        cats.length ? `Most asked for: ${cats.map(([c, n]) => `${CATEGORY_LABEL[c as keyof typeof CATEGORY_LABEL].toLowerCase()} (${n})`).join(', ')}.` : 'No open needs posted right now.',
        weakest ? `The project furthest from starting is ${weakest.name}, at ${pct(readiness(weakest))}. Its biggest gap is ${weakest.requirements.sort((a, b) => (a.committed / a.needed) - (b.committed / b.needed))[0].label.toLowerCase()}.` : '',
      ].filter(Boolean).join('\n\n');
      return { text, links: weakest ? [{ label: weakest.name, to: `/projects/${weakest.id}` }, { label: 'Open the map', to: '/portland' }] : [{ label: 'Open the map', to: '/portland' }] };
    }
    case 'my-impact': {
      const c = circulation(w, me.id);
      const pjs = w.projects.filter((p) => p.requirements.some((r) => r.contributors.includes(me.id)));
      const produced = pjs.filter((p) => p.producedTotal > 0);
      const text = [
        `Since you arrived in week ${w.player!.arrivedWeek + 1}: ${c.yourHours} hours given, an estimated $${c.yourValue} of value put into circulation at the model’s shadow prices.`,
        pjs.length ? `You’re part of ${pjs.map((p) => p.name).join(', ')}.` : 'You haven’t joined a project yet.',
        produced.length ? `Together those have produced ${produced.map((p) => `${p.producedTotal} ${p.output.unit}`).join(' and ')} so far.` : '',
        'These are model estimates, not accounts. The assumptions page shows every number behind them.',
      ].filter(Boolean).join('\n\n');
      return { text, links: [{ label: 'The model’s assumptions', to: '/learn/model' }] };
    }
    case 'how-matching': {
      return {
        text: 'I score each possible match on five things: how well your skills or tags fit (40%), how near it is (25%), whether the times line up (15%), whether the budget works (10%) and whether the amount covers the need (10%). I show you the factors on every match, so you can disagree with me. I only use what you’ve chosen to share: your blueprint sets who sees your skills, needs, schedule, budget and location.',
        links: [{ label: 'Your blueprint and permissions', to: '/you' }, { label: 'How the model works', to: '/learn/model' }],
      };
    }
  }
  return { text: 'I didn’t catch that.' };
}

/** One-line reason for a match, for cards. */
export function matchReason(m: Match): string {
  const top = [...m.factors].sort((a, b) => b.weight * b.score - a.weight * a.score)[0];
  return top ? top.note : '';
}

export function describePerson(w: World, id: Id): string {
  const p = w.people.find((x) => x.id === id);
  if (!p) return '';
  const hood = w.neighborhoods.find((n) => n.id === p.neighborhoodId)!;
  return `${p.name}, ${hood.name}. ${p.bio}`;
}
