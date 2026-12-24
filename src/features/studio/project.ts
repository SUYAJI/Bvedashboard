// Tonight's project: what the room is raising money for during the session, and the three ways a
// member can back it with community credits. One credit moves one dollar.
import { SHOW } from './episode.ts';

export const PROJECT = {
  name: 'Open Kitchen range hood',
  fund: 'Montavilla fund',
  goal: 3000,
  /** Raised before the session started. */
  start: 2140,
  /** What the rest of the room adds, in dollars per step. */
  roomStep: { every: 8, amount: 15 },
} as const;

export const TIERS = [
  { id: 'patron', label: 'Patron', credits: 20 },
  { id: 'sponsor', label: 'Sponsor', credits: 60 },
  { id: 'investor', label: 'Investor', credits: 120 },
] as const;

export type TierId = (typeof TIERS)[number]['id'];

/** Credits a member earns for answering one of the hosts' questions. */
export const ANSWER_REWARD = 20;

/** Dollars raised at broadcast time `t`, with what the member has given tonight. */
export function raisedAt(t: number, backed: number): number {
  const steps = Math.floor(Math.max(0, Math.min(t, SHOW.length)) / PROJECT.roomStep.every);
  return Math.min(PROJECT.goal, PROJECT.start + steps * PROJECT.roomStep.amount + backed);
}

export const canBack = (credits: number, tier: TierId) =>
  credits >= TIERS.find((t) => t.id === tier)!.credits;
