// The Economic Identity Test: five situations, each with one answer for each of the five
// identities. The identity a member leans to is the one they picked most.
import { ECONOMIC_IDENTITIES, type EconomicIdentity } from '../../sim/types.ts';

export { ECONOMIC_IDENTITIES, type EconomicIdentity };

/** What each identity does in a community, in one line. */
export const IDENTITY_LINE: Record<EconomicIdentity, string> = {
  Helper: 'Shows up where a neighbour needs a hand.',
  Builder: 'Turns a plan into something that stands.',
  Connector: 'Knows who should meet whom.',
  Creator: 'Makes the thing nobody had asked for yet.',
  Steward: 'Looks after what the community already holds.',
};

interface Question {
  ask: string;
  /** One answer for each identity. */
  answers: Record<EconomicIdentity, string>;
}

export const QUESTIONS: Question[] = [
  {
    ask: 'A neighbour’s fence came down in the storm. You…',
    answers: {
      Helper: 'Go over with gloves that afternoon.',
      Builder: 'Work out how to rebuild it so it lasts.',
      Connector: 'Call the two people on the block who have built fences.',
      Creator: 'Suggest a shared gate where the gap is.',
      Steward: 'Check which tools are in the shared shed and sign them out.',
    },
  },
  {
    ask: 'Your pod has $400 it did not expect. You would…',
    answers: {
      Helper: 'Ask who is short this month.',
      Builder: 'Finish the shelving in the kitchen.',
      Connector: 'Host a dinner so the pods next door meet yours.',
      Creator: 'Commission a mural for the kitchen wall.',
      Steward: 'Hold it in reserve until there is a plan.',
    },
  },
  {
    ask: 'People usually thank you for…',
    answers: {
      Helper: 'Being there.',
      Builder: 'Getting it finished.',
      Connector: 'The introduction.',
      Creator: 'The idea.',
      Steward: 'Keeping track.',
    },
  },
  {
    ask: 'A new project starts on Saturday. Your first question is…',
    answers: {
      Helper: 'Who needs help getting there?',
      Builder: 'What are we making, and with what?',
      Connector: 'Who else should be in the room?',
      Creator: 'What if we did it differently?',
      Steward: 'What do we already have that we can use?',
    },
  },
  {
    ask: 'At the end of a good week you have…',
    answers: {
      Helper: 'Made someone’s week easier.',
      Builder: 'Something you can point at.',
      Connector: 'Two people now working together.',
      Creator: 'Started something new.',
      Steward: 'Left things in better order than you found them.',
    },
  },
];

/** The order the answers to a question are shown in, so no identity always comes first. */
export const orderFor = (question: number): EconomicIdentity[] =>
  ECONOMIC_IDENTITIES.map((_, i) => ECONOMIC_IDENTITIES[(i + question * 2) % ECONOMIC_IDENTITIES.length]);

/** The identity picked most. Between equals, the one picked first. */
export function leaning(picks: readonly EconomicIdentity[]): EconomicIdentity | null {
  let best: EconomicIdentity | null = null;
  let most = 0;
  for (const identity of picks) {
    const n = picks.filter((p) => p === identity).length;
    if (n > most) [best, most] = [identity, n];
  }
  return best;
}
