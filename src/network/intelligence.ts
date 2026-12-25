// The Community Intelligence Engine. It ranks what fits a member (people who want what they have,
// people who have what they want, places short of hands, gatherings that suit them) and for each
// one it can say why, and which Resource Tokens are involved.
import { freeHoursFor, matchesFor } from '../sim/match.ts';
import { findRequirement } from '../sim/projects.ts';
import type { Id, Match } from '../sim/types.ts';
import { rootFor } from './draft.ts';
import type { Engine } from './engine.ts';
import { headOf } from './network.ts';

interface Reason {
  label: string;
  note: string;
  /** How much of the score this reason carries, 0 to 1. */
  share: number;
}

export interface Ranked {
  match: Match;
  kind: 'offer' | 'need' | 'place' | 'gathering';
  score: number;
  /** Strongest first. Never empty. */
  reasons: Reason[];
  /** The addresses of the tokens the match would draw on. */
  tokens: string[];
}

function reasonsOf(match: Match): Reason[] {
  const whole = match.factors.reduce((sum, factor) => sum + factor.weight * factor.score, 0) || 1;
  return match.factors
    .map((factor) => ({
      label: factor.label,
      note: factor.note,
      share: (factor.weight * factor.score) / whole,
    }))
    .sort((a, b) => b.share - a.share);
}

export interface Intelligence {
  /** Hours a week the member has not yet promised to anyone. */
  free: number;
  ranked: Ranked[];
}

export function rank(engine: Engine, memberId: Id): Intelligence {
  const { world, network } = engine;
  const me = world.people.find((p) => p.id === memberId);
  const matches = matchesFor(world, memberId);
  const real = (addresses: Array<string | undefined>) =>
    addresses.filter((address): address is string => Boolean(address && headOf(network, address)));
  const token = (owner: Id, key: string) => rootFor('dat', `${owner}/${key}`);
  const skills = (tags: string[]) =>
    (me?.skills ?? []).filter((s) => tags.includes(s)).map((s) => token(memberId, `skill/${s}`));

  const ranked: Ranked[] = [
    ...matches.forMyOffers.map((match): Ranked => {
      const need = world.postings.find((p) => p.id === match.targetId);
      return {
        match,
        kind: 'offer',
        score: match.score,
        reasons: reasonsOf(match),
        tokens: real([token(memberId, `service/${match.sourceId}`), ...skills(need?.tags ?? [])]),
      };
    }),
    ...matches.forMyNeeds.map((match): Ranked => {
      const offer = world.postings.find((p) => p.id === match.targetId);
      return {
        match,
        kind: 'need',
        score: match.score,
        reasons: reasonsOf(match),
        tokens: real([
          offer && token(offer.ownerId, `service/${offer.id}`),
          offer?.item && token(offer.ownerId, `product/${offer.item}`),
        ]),
      };
    }),
    ...matches.projects.map((match): Ranked => {
      const project = world.projects.find((p) => p.id === match.targetId);
      const req =
        project && match.requirementId ? findRequirement(project, match.requirementId)?.req : undefined;
      return {
        match,
        kind: 'place',
        score: match.score,
        reasons: reasonsOf(match),
        tokens: real([token(memberId, 'time'), ...skills(req?.tags ?? [])]),
      };
    }),
    ...matches.events.map((match): Ranked => ({
      match,
      kind: 'gathering',
      score: match.score,
      reasons: reasonsOf(match),
      tokens: real([token(memberId, 'time')]),
    })),
  ];
  return { free: freeHoursFor(world, memberId), ranked };
}

/** Below this share of the score, a reason is not one Blue would give. */
const WORTH_SAYING = 0.12;

/** A match's strongest reasons, as Blue would say them. */
export function sayWhy({ reasons }: Ranked, most = 3): string {
  const [first, ...others] = reasons
    .filter((reason, i) => i === 0 || reason.share >= WORTH_SAYING)
    .slice(0, most)
    .map((reason) => reason.note);
  const rest = others.map((note, i) =>
    i > 0 ? note.replace(/^(It|You)\b/, (word) => word.toLowerCase()) : note,
  );
  return `${first}.${rest.length ? ` ${rest.join(', and ')}.` : ''}`;
}
